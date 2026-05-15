# Iconroom 

Iconroom은 Figma에서 가져온 SVG 아이콘을 프로젝트 안에서 확인하고, 정리하고, 타입 안전한 React 아이콘 컴포넌트로 사용할 수 있게 해주는 프론트엔드 개발자용 SVG 아이콘 워크스페이스 도구입니다.

## 기획 의도

프론트엔드 프로젝트에서는 디자이너가 Figma에서 작업한 SVG 아이콘을 개발자가 프로젝트로 가져와 사용해야 합니다. 하지만 실제 개발 과정에서는 SVG를 단순히 컴포넌트로 변환하는 것만으로는 충분하지 않습니다.

SVG를 단순 React 컴포넌트로 바꿔주려면 SVGR을 사용하면 됩니다. 하지만 프로젝트 안에 어떤 아이콘이 있는지 확인하거나, 변환된 아이콘이 실제 UI에서 어떻게 보이는지 살펴보거나, 일관된 방식으로 안전하게 사용하는 것까지 제공하지는 않습니다.

Iconroom은 그 문제를 해결하기 위해 개발중입니다.

## 핵심

디자이너가 Figma에서 제공한 SVG를 프로젝트에 추가할 때 개발자는 매번 비슷한 작업을 반복합니다.

- SVG 파일 저장
- 파일명과 컴포넌트명 결정
- `fill`, `stroke`, `width`, `height`, `viewBox` 정리
- SVGR 변환
- React 컴포넌트 export
- 아이콘 이름 타입 관리
- 실제 화면에서 잘 보이는지 확인
- 이미 있는 아이콘인지 확인
- 사용 코드 작성

이 과정은 아이콘이 적을 때는 간단하지만, 아이콘이 늘어나고 여러 개발자가 함께 작업하면 쉽게 흐트러집니다.

## 해결하려는 것

Iconroom은 SVG 아이콘을 프로젝트에서 다음 순서로 관리할 수 있습니다.

```txt
Figma SVG 추가
-> 자동 정리
-> React 컴포넌트 생성
-> IconName 타입 생성
-> 로컬 프리뷰에서 확인
-> 사용 코드 복사
-> 프로젝트에서 일관되게 사용
```

즉, Iconroom은 단순 변환기가 아니라 SVG 아이콘을 프로젝트의 개발 자산으로 관리하는 도구입니다.

## SVGR과의 차이

SVGR을 기반으로 다음 기능들 제공합니다.

- 프로젝트 아이콘 목록 관리
- SVG 정리 및 품질 검사
- 타입 자동 생성
- 공통 `Icon` 컴포넌트
- 로컬 프리뷰 갤러리
- 사용 코드 복사
- 파일 watch 기반 개발 경험
- 투톤, 다크모드, 색상, 크기 확인

```txt
SVGR = 변환 엔진
Iconroom = 아이콘 운영 워크스페이스
```

## 현재 MVP

현재 MVP는 config 파일과 preview 없이 CLI 옵션만으로 동작하는 최소 흐름을 제공합니다.

```bash
iconroom generate --input src/icons/svg --output src/icons/generated --runtime src/icons
```

이 명령은 지정한 SVG 폴더를 읽어서 다음 파일을 생성합니다.

```txt
src/icons/generated/*.tsx
src/icons/generated/index.ts
src/icons/generated/types.ts
src/icons/generated/manifest.json
src/icons/Icon.tsx
src/icons/index.ts
```

SVG 품질 확인은 다음 명령으로 실행합니다.

```bash
iconroom check --input src/icons/svg
```

MVP에서 감지하는 항목은 다음과 같습니다.

- `viewBox` 누락
- 고정 `width`, `height`
- 하드코딩된 `fill`, `stroke` 색상
- `style` 내부 색상 선언
- DOM 충돌 가능성이 있는 일반적인 `id`

## 사용 예시

```bash
npx iconroom init
npx iconroom generate --input src/assets/icons --output src/icons/generated --runtime src/icons
npx iconroom check --input src/assets/icons
```

```tsx
import { Icon } from "@/icons";

<Icon name="close" size={20} />
<Icon name="checkMark" size={16} bgColor="#1751F1" fgColor="#FFFFFF" />
```

## 계획

- `iconroom`: CLI entrypoint
- `@iconroom/core`: SVG scan, normalize, check, generate pipeline
- `@iconroom/react`: React runtime component template
- `@iconroom/preview`: local icon gallery
