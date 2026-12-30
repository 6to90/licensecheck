<div align="center">

[English](../../README.md) · **한국어**

# licensecheck: node_modules 라이선스 점검

### 의존성에 숨은 GPL, AGPL, 불명 라이선스를 찾습니다.

**제품을 내기 전에 의존성의 라이선스를 확인하세요.**

[![CI](https://github.com/6to90/licensecheck/actions/workflows/ci.yml/badge.svg)](https://github.com/6to90/licensecheck/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/6to90/licensecheck?style=flat-square&logo=github)](https://github.com/6to90/licensecheck/stargazers)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square)
![node 18+](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square)

**[Source](https://github.com/6to90/licensecheck) · [Issues](https://github.com/6to90/licensecheck/issues) · [LLM Community](https://www.llm-community.com/board/showcase)**

[빠른 시작](#빠른-시작) · [실제 실행 결과](#실제-실행-결과) · [동작 방식](#동작-방식) · [무엇을 점검하나요](#무엇을-점검하나요) · [자주 묻는 질문](#자주-묻는-질문) · [문서](#문서)

<code>npx github:6to90/licensecheck</code>

</div>

> [!IMPORTANT]
> licensecheck은(는) [6to90/licensecheck](https://github.com/6to90/licensecheck)에서만 받으세요. `npx github:6to90/licensecheck`로 실행하며, 의존성이 0이라 다른 것을 설치하지 않습니다. 이름이 비슷한 패키지나 복사된 README는 공식 배포를 뜻하지 않습니다.

<div align="center">

<br />

<img src="../assets/demo.svg" alt="licensecheck terminal output from a real run" width="900" />

<br /><br />

</div>

---

전이 의존성 중 GPL이나 AGPL 패키지 하나가 내 코드로 할 수 있는 일을 바꿀 수 있습니다. licensecheck는 중첩된 복사본과 pnpm 저장소를 포함해 `node_modules`의 모든 패키지를 읽고, 허용형, 약한 카피레프트, 강한 카피레프트, 불명으로 분류합니다.

법률 자문이 아니라, 어떤 패키지부터 읽어 봐야 하는지 알려 주는 도구입니다.

## 빠른 시작

Needs [Node.js 18+](https://nodejs.org/). Nothing to install: `npx` fetches it from GitHub and runs it.

```bash
npm install                                    # licensecheck reads node_modules
npx github:6to90/licensecheck                  # classify every dependency
npx github:6to90/licensecheck --fail-on=weak   # strict policy for CI
npx github:6to90/licensecheck --production     # 루트 package.json의 dependencies에서 시작해 설치된 하위 의존성까지 검사
```

### CI에서 라이선스 정책 강제하기

```yaml
- run: npm ci
- run: npx github:6to90/licensecheck --fail-on=weak   # strong | weak | unknown
```

## 실제 실행 결과

<table>
<tbody>
<tr>
<td>
<h3>실제 Next.js 앱에 실행</h3>
<p>중첩 포함 패키지 1,197개: 허용형 1,188, 약한 카피레프트 7, 강한 카피레프트 0, 직접 읽어야 하는 소스공개형(FSL) 2.</p>
</td>
</tr>
<tr>
<td>
<h3>SPDX 표현식 이해</h3>
<p>`MIT OR GPL-3.0`은 허용형(선택 가능), `MIT AND GPL-3.0`은 강한 카피레프트(둘 다 적용)로 분류합니다.</p>
</td>
</tr>
<tr>
<td>
<h3>조용히 건너뛰지 않기</h3>
<p>깨진 `package.json`은 건너뛰지 않고 "불명"으로 보고합니다.</p>
</td>
</tr>
</tbody>
</table>

## 동작 방식

licensecheck는 `node_modules`를 재귀적으로 순회하며(심볼릭 링크는 실제 경로로 중복 제거) 각 `package.json`의 `license` 필드를 읽어 분류합니다. `UNLICENSED`(독점)와 인식하지 못한 식별자는 불명으로 보고합니다.

`--production`은 루트 `package.json`에서 시작해 각 패키지의 `dependencies`만 따라갑니다. 개발 도구에서만 사용하는 패키지는 제외하고, 앱에서도 사용하는 패키지는 포함합니다. 이 옵션은 설치된 패키지만 검사하며 잠금 파일은 읽지 않습니다.

## 무엇을 점검하나요

- **허용형**: MIT, ISC, BSD, Apache-2.0, OFL. 대체로 문제없고 고지문만 유지하면 됩니다.
- **약한 카피레프트**: LGPL, MPL, EPL. 라이브러리를 수정하지 않으면 보통 괜찮습니다.
- **강한 카피레프트**: GPL, AGPL, SSPL. 내 코드의 공개를 강제할 수 있으니 반드시 읽어 보세요.
- **불명**: `UNLICENSED`, FSL, 누락, 파싱 불가. 직접 읽어 보세요.

### 종료 코드

`0` 정상 · `1` 정책 위반(`--fail-on`, 기본 `strong`) · `2` 오류.

### 한계

`license` 필드만 읽고(LICENSE 파일은 읽지 않음), SPDX 표현식의 괄호는 평탄화합니다.

## 자주 묻는 질문

<details>
<summary><strong>법률 자문인가요?</strong></summary>

아니요. 각 패키지의 `license` 필드를 읽어 어디를 봐야 하는지 알려 줄 뿐입니다. 판단은 변호사에게 맡기세요.

</details>

<details>
<summary><strong>Yarn PnP도 지원하나요?</strong></summary>

아니요. 읽을 `node_modules`가 없습니다. npm, pnpm, 또는 `nodeLinker: node-modules`를 쓰는 Yarn을 사용하세요.

</details>

<details>
<summary><strong>폰트 라이선스(OFL)가 왜 허용형인가요?</strong></summary>

OFL(SIL Open Font License)은 허용형으로 분류합니다. 폰트가 문제가 되는 경우는 드뭅니다.

</details>

## 문서

- [소스](../../licensecheck.mjs): 빌드 단계 없는 단일 파일.
- [테스트](../../licensecheck.test.mjs): `npm test` (CI에서 Node 18, 20, 22).
- [CI 워크플로](../../.github/workflows/ci.yml)
- [보안 정책](../../SECURITY.md)

## 커뮤니티 & 지원

- **버그, 오탐, 아이디어**: [GitHub 이슈 열기](https://github.com/6to90/licensecheck/issues)
- **토론**: [LLM 커뮤니티](https://www.llm-community.com/board/showcase)에도 글을 올립니다
- **배포 사고를 막아 줬다면 저장소에 스타를 눌러 주세요.**

## 출시 전 점검 도구 모음

| 도구 | 잡아내는 것 |
|---|---|
| [launchcheck](https://github.com/6to90/launchcheck) | 빠진 보안 헤더, SEO 태그, 만료되는 TLS, 깨진 링크 |
| [secretscan](https://github.com/6to90/secretscan) | 커밋 직전의 API 키·개인키 |
| [envcheck](https://github.com/6to90/envcheck) | `.env.example`에 빠진, 코드가 쓰는 환경변수 |

## 기여하기

오탐이나 빠진 패턴을 찾으셨나요? 공유할 수 있는 가장 작은 예시와 함께 [이슈를 열어](https://github.com/6to90/licensecheck/issues) 주시거나 [풀 리퀘스트](https://github.com/6to90/licensecheck/pulls)를 보내 주세요.

개발 환경은 [CONTRIBUTING.md](../../CONTRIBUTING.md)를 보세요. 테스트는 `npm test`로 실행합니다.

## 면책

licensecheck은(는) 직접 소유했거나 점검 권한이 있는 프로젝트와 사이트에만 사용하세요. 결과는 휴리스틱이며 보안 감사나 법률 자문이 아니고, 어떠한 보증도 제공하지 않습니다.

## 라이선스

[MIT](../../LICENSE)

licensecheck은(는) 의존성이 0이라 별도로 표기할 서드파티 코드가 없습니다.
