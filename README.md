# TagExplorer

커스텀 태그, README 미리보기, 파일 실행을 지원하는 Windows용 데스크톱 파일 탐색기입니다. Tauri v2 기반으로 구성되어 있고, Rust 백엔드가 디렉토리 읽기와 검색을 담당합니다.

## 핵심 기능

- 빠른 디렉토리 탐색
- 리스트/그리드 뷰 전환
- 하위 폴더 파일 검색
- 폴더별 README 미리보기
- 파일/폴더 태그 지정 및 태그 필터링
- 즐겨찾기 경로 저장
- 확장자별 커스텀 실행 프로그램 연결
- 창 크기/위치 자동 저장 및 복원

## 기술 스택

| 구분 | 선택 |
|------|------|
| Desktop shell | Tauri v2 |
| Frontend | React 19 + TypeScript + Vite |
| Backend | Rust |
| DB | SQLite (`tauri-plugin-sql`) |
| Search | `ignore` crate |
| List virtualization | `@tanstack/react-virtual` |
| Window state | `tauri-plugin-window-state` |

## 현재 구현 범위

### 파일 탐색

- 현재 경로의 파일/폴더 목록 조회
- 리스트 뷰와 그리드(아이콘) 뷰 전환 (세그먼트 컨트롤)
- 디렉토리 우선, 이름순 정렬
- `..` 항목으로 상위 폴더 이동
- 더블클릭으로 폴더 진입
- 마지막 방문 경로 저장 및 복원
- 창 크기/위치 자동 저장 및 복원
- 메모리 캐시 기반 디렉토리 조회 최적화
- 활성 패널 테두리 강조 표시

### 파일 검색

- 현재 디렉토리 기준 재귀 검색
- 300ms 디바운스 실시간 검색
- 최대 깊이 10, 최대 200개 결과 제한
- 검색 결과에 상대 경로 축약 표시
- 검색어 초기화 버튼 제공

### README 미리보기

- `README.md`, `readme.md`, `README.txt`, `readme.txt`, `README`, `Readme.md` 탐지
- 여러 README가 있으면 가장 최근 수정 파일 선택
- Markdown 또는 plain text로 우측 패널에 표시
- 패널 닫기 지원

### 태그

- 파일/폴더에 태그 추가 및 제거
- 태그 생성 및 삭제
- 현재 디렉토리 기준 태그 필터 바 노출
- 태그 필터링으로 목록 좁히기
- SQLite에 영속 저장

### 즐겨찾기

- 현재 경로를 즐겨찾기에 저장
- 드롭다운에서 즐겨찾기 경로 빠른 이동
- F1으로 경로 입력창 포커스 및 드롭다운 오픈

### 파일 실행

- 기본 연결 프로그램으로 파일 실행
- 확장자별 커스텀 실행 프로그램 저장
- 우클릭 메뉴에서 `Open with...` 설정

### 키보드 사용성

- `F1`: 경로 입력창 포커스 + 즐겨찾기 목록
- `F2`: 검색 입력창 포커스
- `ArrowUp` / `ArrowDown`: 목록 선택 이동 (그리드 뷰에서는 행 단위)
- `ArrowLeft` / `ArrowRight`: 그리드 뷰에서 좌우 이동
- `Enter`: 선택한 폴더 진입
- `Backspace`: 상위 폴더 이동
- `Home` / `End`: 목록 처음/끝 이동
- `PageUp` / `PageDown`: 페이지 단위 이동
- 영문/숫자 1글자 입력: 해당 글자로 시작하는 파일 점프
- `Escape`: 즐겨찾기 드롭다운 닫기

## 실행 방법

### 요구 사항

- Windows
- Rust 1.89+
- Node.js 22+
- npm 10+
- WebView2 Runtime

### 개발 실행

```bash
npm install
npm run tauri dev
```

### 프로덕션 빌드

```bash
npm run tauri build
```

## 프로젝트 구조

```text
tagExplorer
├─ src/                 # React UI
├─ src-tauri/src/       # Rust commands, cache, app bootstrap
├─ docs/                # 프로젝트 문서
├─ public/              # 정적 파일
└─ dist/                # 프론트엔드 빌드 결과물
```

## 문서

- [프로젝트 상태](docs/project-status.md)
- [아키텍처](docs/architecture.md)
- [개발 워크플로](docs/workflow.md)
- [트러블슈팅](docs/troubleshooting.md)
- [개선 로드맵](docs/roadmap.md)

## 제한 사항

- Windows 경로 구분자(`\`) 기준으로 동작합니다.
- 검색은 파일 내용이 아니라 이름 기준입니다.
- 태그 필터는 현재 디렉토리에서 확인 가능한 태그 중심으로 노출됩니다.
- 대용량 Markdown 렌더링 최적화는 아직 별도 적용하지 않았습니다.
