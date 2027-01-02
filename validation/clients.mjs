// Local protocol fixtures exercise installed clients without sending prompts to a hosted model.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

function events(client, model, command) {
  if (client === "codex") {
    const item = command
      ? {type:"function_call",name:"exec_command",call_id:"call_audit",id:"fc_audit",arguments:JSON.stringify({cmd:command,login:false})}
      : {type:"message",role:"assistant",id:"msg_1",content:[{type:"output_text",text:"Fixture completed."}]};
    const id = command ? "resp_1" : "resp_2";
    return [
      {type:"response.created",response:{id}},
      {type:"response.output_item.done",item,output_index:0},
      {type:"response.completed",response:{id,status:"completed",output:[item]}}
    ];
  }
  const block = command ? {type:"tool_use",id:"toolu_audit",name:"Bash",input:{}} : {type:"text",text:""};
  const delta = command ? {type:"input_json_delta",partial_json:JSON.stringify({command})} : {type:"text_delta",text:"Fixture completed."};
  const usage = {input_tokens:0,output_tokens:0};
  return [
    {type:"message_start",message:{type:"message",id:"msg_1",role:"assistant",model,content:[],stop_reason:null,stop_sequence:null,usage}},
    {type:"content_block_start",index:0,content_block:block},
    {type:"content_block_delta",index:0,delta},
    {type:"content_block_stop",index:0},
    {type:"message_delta",delta:{stop_reason:command ? "tool_use" : "end_turn",stop_sequence:null},usage},
    {type:"message_stop"}
  ];
}

async function exercise(client, license, exit, scan, policy) {
  const root = mkdtempSync(join(realpathSync(tmpdir()),"lc-client-"));
  const home = join(root,"home");
  const cli = join(root,"tool/licensecheck.mjs");
  const app = join(root,"app");
  const command = "node " + cli + " --report=json -- " + app;
  let invoked = false, received = false;
  let expected;
  const server = createServer(async (req,res) => {
    if (req.method !== "POST" || !/^\/v1\/(messages|responses)(\?|$)/.test(req.url)) return res.writeHead(404).end();
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks));
    const input = body.input ?? body.messages;
    const hasSkill = JSON.stringify(input).includes("## Collect evidence");
    const call = hasSkill && !invoked;
    if (invoked) {
      const result = client === "codex"
        ? input.find(item => item.type === "function_call_output" && item.call_id === "call_audit")
        : input.flatMap(item => item.content).find(part => part?.type === "tool_result" && part.tool_use_id === "toolu_audit");
      const lines = (result?.output ?? result?.content ?? "").split(/\r?\n/);
      const status = client === "codex"
        ? lines.includes("Process exited with code " + exit)
        : result?.is_error === (exit !== 0) && (!exit || lines.includes("Exit code " + exit));
      received = status && lines.includes(expected);
    }
    invoked ||= call;
    res.writeHead(200,{"Content-Type":"text/event-stream"});
    for (const e of events(client,body.model,call && command)) res.write("event: "+e.type+"\ndata: "+JSON.stringify(e)+"\n\n");
    res.end();
  });
  try {
    assert.match(root,/^[A-Za-z0-9_./-]+$/);
    mkdirSync(home);
    mkdirSync(join(app,"node_modules/example"),{recursive:true});
    writeFileSync(join(app,"node_modules/example/package.json"),JSON.stringify({name:"example",version:"1.0.0",license}));
    cpSync("lib",join(root,"tool/lib"),{recursive:true});
    for (const name of ["package.json","licensecheck.mjs"]) copyFileSync(name,join(root,"tool",name));
    const direct = spawnSync(process.execPath,[cli,"--report=json","--",app],{encoding:"utf8",timeout:10000});
    assert.equal(direct.status,exit);
    expected = direct.stdout.trimEnd();
    const report = JSON.parse(expected);
    assert.deepEqual([report.scanStatus, report.policyStatus, report.summary.total],[scan,policy,1]);
    execFileSync(process.execPath,["tools/install-skill.mjs",client,root]);
    server.listen(0,"127.0.0.1");
    await once(server,"listening");
    const url = "http://127.0.0.1:"+server.address().port;
    const env = {PATH:process.env.PATH,HOME:home,LANG:"en_US.UTF-8",TERM:"dumb",NO_PROXY:"127.0.0.1",
      CODEX_HOME:home,CLAUDE_CONFIG_DIR:home,CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC:"1",
      ANTHROPIC_API_KEY:"local-fixture",ANTHROPIC_BASE_URL:url};
    const prompt = " Audit " + app + " with " + cli;
    const args = client === "claude"
      ? ["--setting-sources","project","--no-session-persistence","--allowedTools","Bash(node *)","--output-format","json","-p","/licensecheck-audit"+prompt]
      : ["exec","--sandbox","read-only","--ephemeral","--skip-git-repo-check","-c",'model_provider="fixture"',
        "-c",'model_providers.fixture={name="fixture",wire_api="responses",base_url="'+url+'/v1"}',"-m","gpt-5.4","--json","$licensecheck-audit"+prompt];
    const child = spawn(client,args,{cwd:root,env,stdio:"ignore",timeout:45000});
    const [code] = await once(child,"close");
    console.log({client,code,license,exit,scan,policy,skillLoaded:invoked,reportMatched:received});
    assert.ok(code === 0 && invoked && received);
  } finally {
    server.close();
    rmSync(root,{recursive:true,force:true});
  }
}
for (const client of ["codex","claude"]) {
  await exercise(client,"MIT OR GPL-3.0-only",0,"COMPLETE","PASS");
  await exercise(client,"MIT AND GPL-3.0-only",1,"COMPLETE","VIOLATION");
  await exercise(client,"MIT WITH bogus",2,"PARTIAL","INDETERMINATE");
}
