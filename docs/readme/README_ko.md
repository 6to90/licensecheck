# LICENSECHECK 2.0

[English](../../README.md) · [사용법과 정책](../usage.md) · [검사 범위](../architecture.md)

설치된 Node.js 의존성의 라이선스 선언과 근거를 읽고 프로젝트 정책을 적용합니다.
현재 버전은 공개 배포 전인 2.0.0-rc.3입니다. Node.js 18 이상에서 별도 런타임 의존성이나 API 없이 실행합니다.

npm의 동명 패키지 `licensecheck`는 다른 프로젝트입니다. 아래 URL 전체를 사용하세요.
신뢰하는 디렉터리에서 아래 명령 하나로 고정된 버전을 내려받아 검사할 수 있습니다.

```sh
npx --yes --ignore-scripts https://codeload.github.com/6to90/licensecheck/tar.gz/a25eb1829379cca51155035616f7a3c1355c0326 /path/to/app
```

오프라인 검사는 검토한 RC.3 저장소에서 다음 명령을 실행하세요. 검사할 프로젝트에
`node_modules`가 있어야 합니다.

```sh
node licensecheck.mjs /path/to/app
node licensecheck.mjs /path/to/app --strict --ci
node licensecheck.mjs /path/to/app --policy licenses.json --markdown
```

먼저 검사 상태를 확인하세요. COMPLETE는 지원하는 설치 범위의 검사가 끝났다는 뜻입니다.
PARTIAL과 FAILED는 누락이나 오류가 있는 상태로 출시 판단을 보류해야 합니다.
기본 정책은 강한 카피레프트와 일부 제한적 라이선스를 차단합니다.
약한 카피레프트와 미확인 항목은 경고하며 `--strict`로 차단할 수 있습니다.

종료 코드 0은 검사 완료 후 통과 또는 경고, 1은 확인된 정책 위반, 2는 그 밖의 검사 실패나 설정 오류입니다.
자동화에는 `--ci` 또는 `--report=json`을 사용하세요. 기존 `--json`은 패키지 배열만 반환합니다.

잠금 파일 단독 검사, Yarn PnP, pnpm YAML 워크스페이스 탐색은 지원하지 않습니다.
일반 라이선스 본문이나 고지문만으로 라이선스를 확정하지 않습니다.
법적 의무는 실제 사용, 수정, 배포, 네트워크 제공 방식과 원문을 토대로 별도 검토하세요.

[MIT](../../LICENSE) · [SPDX 데이터 출처](../../SPDX-DATA.md) · [RC.3 검증](../rc3/README.md) · [RC.2 검증](../rc2/README.md) · [Skill 설치](../agents.md)
