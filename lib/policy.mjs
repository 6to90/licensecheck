import { parse, normalize, evaluate } from "./spdx.mjs";

const statuses = ["PASS", "WARNING", "VIOLATION"];
function check(ok) {
  if (!ok) throw Error("invalid policy");
}
function fields(obj, keys) {
  check(obj && typeof obj === "object" && !Array.isArray(obj) && Object.keys(obj).every(k => keys.includes(k)));
}

export function compile(config = {}, failOn = "strong", strict = false) {
  fields(config, ["allow", "deny", "warn", "unknown", "exceptions", "strict"]);
  check(["strong", "weak", "unknown"].includes(failOn));
  check(!Object.hasOwn(config, "strict") || typeof config.strict === "boolean");
  check(!Object.hasOwn(config, "unknown") || ["warn", "deny"].includes(config.unknown));
  const rules = new Map();
  const policy = { failOn, strict: strict || config.strict === true, unknown: config.unknown ?? "warn" };
  for (const key of ["allow", "warn", "deny"]) {
    if (!Object.hasOwn(config, key)) continue;
    check(Array.isArray(config[key]) && config[key].length > 0);
    policy[key] = config[key].map(raw => {
      const { value } = parse(raw);
      check(value && !rules.has(value));
      rules.set(value, key);
      return value;
    });
  }
  if (Object.hasOwn(config, "exceptions")) {
    check(Array.isArray(config.exceptions));
    policy.exceptions = config.exceptions.map(e => {
      fields(e, ["name", "version", "license"]);
      check(typeof e.name === "string" && /^(?:@[\w.-]+\/)?[\w.-]+$/.test(e.name));
      check(!Object.hasOwn(e, "version") || (typeof e.version === "string" && /^[\w.+-]+$/.test(e.version)));
      return { ...e, license: normalize(parse(e.license)) };
    });
  }

  function decide(name, version, tree) {
    const reasons = [];
    const score = evaluate(tree ?? { value: "UNKNOWN", risk: 3 }, ({ id, value, risk }) => {
      const base = rules.get(id) ?? rules.get(id?.replace(/\+$/, ""));
      // Permission to use one term does not extend to a modified grant.
      const rule = rules.get(value) ?? (base === "allow" ? undefined : base);
      let level, reason;
      if (rule) {
        level = { allow: 0, warn: 1, deny: 2 }[rule];
        reason = rule;
      } else if (policy.allow) {
        level = 2;
        reason = "outside allow list";
      } else if (risk === 3) {
        level = policy.unknown === "deny" || failOn === "unknown" ? 2 : 1;
        reason = "unclassified";
      } else {
        level = risk === 1 && failOn !== "strong" ? 2 : risk;
        reason = "threshold " + failOn;
      }
      if (policy.strict && level === 1) level = 2;
      reasons.push({ value, reason, status: statuses[level] });
      return level;
    });
    const license = tree && normalize(tree);
    const exception = policy.exceptions?.find(e => e.name === name && (!e.version || e.version === version) && e.license === license);
    return { status: statuses[exception ? 0 : score], reasons, exception };
  }
  return { policy, decide };
}
