This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 관리자 광고 실적

관리자는 마이페이지의 **앱 광고 실적**(`/admin/admob`)에서 최근 7일/30일
AdMob 네트워크 추정 수익·노출·요청·클릭과 파생 지표를 확인할 수 있습니다. 로그인과 App Check는 기존 동숲 웹 경로를 사용하고, 데이터 접근 권한은 백엔드가 확인합니다. 광고를 새로 송출하거나 모바일 앱을 변경하지 않습니다.

웹 서버 런타임의 `ADMOB_WEB_ACCESS_KEY`에는 백엔드와 같은 서버 간 비밀 키를 적용합니다.
`NEXT_PUBLIC_` 값, 공개 빌드 인자 또는 코드에 넣지 않습니다. Google OAuth 자격증명은 웹 서버에도 넣지 않습니다.
백엔드 관리자 보고서 연동과 설정이 없으면 화면은 실적 조회 실패 상태를 표시합니다.

광고 실적 집계 회귀 테스트는 Node.js 22.6 이상에서 `npm run test:admob`으로 실행합니다.
