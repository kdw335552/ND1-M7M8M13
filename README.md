# ND1 실습 가이드 — Vercel 배포

정적 사이트입니다. 빌드 과정이 없습니다.

## 방법 A — GitHub 웹 업로드 (가장 쉬움)
1. github.com → New repository 생성 (Public 또는 Private)
2. "uploading an existing file" 클릭 → 이 폴더의 **모든 파일을 드래그**해 업로드 → Commit
3. vercel.com → Add New → Project → 해당 레포 Import
4. **Framework Preset: Other**, Build Command 비움, Output Directory `./`
5. Deploy

## 방법 B — git CLI
```bash
cd deploy_vercel
git init
git add .
git commit -m "ND1 실습 가이드"
git branch -M main
git remote add origin https://github.com/<사용자>/<레포>.git
git push -u origin main
```
이후 Vercel에서 Import (방법 A의 3~5번).

## 포함 파일
- index.dc.html (허브) · M7/M8/M13.dc.html (환경설정) · *_Labs.dc.html (실습)
- guide.js · support.js (실행 스크립트 — 삭제·이동 금지)
- vercel.json (루트 `/` → 허브 연결)

## 주의
- 모든 파일은 **같은 폴더(루트)** 에 있어야 합니다.
- `vercel.json` 덕분에 배포 주소 `/`로 접속하면 허브가 열립니다.
- 인터넷 연결 시 폰트(Pretendard·JetBrains Mono)가 CDN에서 로드됩니다.
