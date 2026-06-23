# Iconroom

Iconroom은 디자이너 없이도 개발자가 직접 AI로 SVG 아이콘을 생성할 수 있습니다.

사용자가 생성하고 싶은 아이콘의 정보를 입력하면 결과가 generate 됩니다.
그 후에 복사, 저장 등의 액션으로 직접 만든 아이콘을 사용할 수 있습니다.

## 실행방법

```bash
pnpm install
pnpm dev
```

## 빌드

```bash
pnpm build
```

## AI API

프론트엔드는 직접 AI API 키를 들고 있지 않습니다. 생성 버튼을 누르면 다음 endpoint로 요청합니다.

```txt
POST /api/generate-icon
```

배포 환경에서 다른 URL을 쓰려면 `.env`에 지정합니다.

```bash
VITE_ICONROOM_API_URL=https://your-api.example.com/generate-icon
```

요청 body:

```json
{
  "description": "검색 가능한 문서 아이콘",
  "style": "outline",
  "size": 24
}
```

응답 body:

```json
{
  "svg": "<svg ...>...</svg>"
}
```

생성된 SVG는 앱에 저장하지 않습니다. 사용자가 preview에서 확인한 뒤 SVG 코드 복사, SVG 저장, PNG 저장 중 필요한 액션만 수행합니다.
