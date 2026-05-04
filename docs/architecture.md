# 시스템 아키텍처

## 개요

TagExplorer는 Tauri v2 기반 Windows 데스크톱 앱입니다. 화면은 React가 담당하고, 파일 시스템 접근과 일부 운영체제 연동은 Rust 명령으로 처리합니다. 사용자 데이터는 SQLite에 저장됩니다.

## 레이어 구성

```text
React UI
  ├─ App.tsx (조합 및 렌더링)
  ├─ hooks/ (useDirectory, useSearch, useFavorites, useTagFilter)
  ├─ 컴포넌트 (TagPopover, TagFilter, ContextMenu, AssocPopover)
  ├─ 데이터 모듈 (tags, favorites, fileAssoc → db.ts 싱글턴)
  ├─ utils.ts (포맷팅, 경로 축약)
  ├─ Tauri invoke
  └─ SQLite plugin 사용

Rust backend
  ├─ 디렉토리 읽기
  ├─ 파일 검색
  ├─ README 로드
  ├─ 홈 경로 조회
  ├─ 파일 실행
  └─ 창 상태 저장/복원 (window-state 플러그인)

SQLite
  ├─ tags
  ├─ file_tags
  ├─ favorites
  └─ file_associations
```

## 핵심 모듈

### Frontend

- `src/App.tsx`
  화면의 주요 상태와 사용자 상호작용을 관리합니다. 커스텀 훅으로 로직이 분리되어 있습니다.
- `src/hooks/useDirectory.ts`
  디렉토리 탐색, README 로드, 마지막 경로 저장을 담당합니다.
- `src/hooks/useSearch.ts`
  실시간 파일 검색(300ms 디바운스)을 담당합니다.
- `src/hooks/useFavorites.ts`
  즐겨찾기 CRUD 및 드롭다운 상태를 관리합니다.
- `src/hooks/useTagFilter.ts`
  태그 필터링 및 파일별 태그 맵을 관리합니다.
- `src/db.ts`
  SQLite 싱글턴 인스턴스를 관리합니다.
- `src/utils.ts`
  포맷팅, 경로 축약 등 유틸리티 함수를 제공합니다.
- `src/tags.ts`
  태그 조회, 생성, 삭제, 파일 연결 로직을 담당합니다.
- `src/favorites.ts`
  즐겨찾기 경로 CRUD를 담당합니다.
- `src/fileAssoc.ts`
  확장자별 사용자 지정 프로그램 연결을 저장합니다.
- `src/TagPopover.tsx`
  파일/폴더별 태그 편집 UI입니다.
- `src/TagFilter.tsx`
  현재 디렉토리 기준 태그 필터 UI입니다.
- `src/ContextMenu.tsx`
  파일/폴더 우클릭 컨텍스트 메뉴입니다.
- `src/AssocPopover.tsx`
  확장자별 실행 프로그램 연결 팝오버입니다.

### Backend

- `src-tauri/src/lib.rs`
  Tauri 앱 초기화, SQL 플러그인 등록, window-state 플러그인 등록, 마이그레이션 정의를 담당합니다.
- `src-tauri/src/explorer.rs`
  디렉토리 읽기, 검색, README 조회, 파일 실행 커맨드를 제공합니다.
- `src-tauri/src/cache.rs`
  디렉토리 목록 캐시를 관리합니다.

## 현재 동작 방식

### 디렉토리 읽기

- `read_directory` 명령이 현재 경로를 읽습니다.
- 결과는 디렉토리 우선, 이름순으로 정렬됩니다.
- 최근 조회한 경로는 5초 TTL 메모리 캐시에 저장됩니다.
- 캐시 엔트리는 최대 50개까지 유지됩니다.

### 검색

- `search_files` 명령은 `ignore::WalkBuilder`를 사용합니다.
- 현재 경로 아래 최대 깊이 10까지 탐색합니다.
- 이름 기준 부분 일치 검색이며, 최대 200개 결과를 반환합니다.
- 검색은 프론트엔드에서 300ms 디바운스로 호출됩니다.

### README 미리보기

- 폴더 진입 시 `get_readme`를 호출합니다.
- 미리 정한 README 후보 파일 중 가장 최근 수정 파일을 선택합니다.
- `.md`는 Markdown으로, 나머지는 plain text로 렌더링합니다.

### 태그 / 즐겨찾기 / 파일 연결

- 이 세 기능은 프론트엔드에서 `tauri-plugin-sql`을 통해 직접 SQLite를 사용합니다.
- Rust 커맨드 레이어를 거치지 않고, UI 로직에서 바로 질의합니다.
- 앱 시작 시 마이그레이션이 자동 적용됩니다.

## 데이터 흐름

```text
경로 이동
  UI 입력 → invoke(read_directory) → Rust → 목록 반환 → React 렌더

검색
  검색어 입력 → 300ms 대기 → invoke(search_files) → 결과 목록 교체

README
  폴더 진입 → invoke(get_readme) → README 패널 업데이트

태그
  우클릭 → TagPopover → SQLite 갱신 → 목록 태그 정보 재조회

파일 실행
  더블클릭 → 확장자별 연결 확인 → invoke(open_file)
```

## 데이터베이스 스키마

```sql
CREATE TABLE tags (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE file_tags (
    id INTEGER PRIMARY KEY,
    path TEXT NOT NULL,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    UNIQUE(path, tag_id)
);

CREATE INDEX idx_file_tags_path ON file_tags(path);
CREATE INDEX idx_file_tags_tag ON file_tags(tag_id);

CREATE TABLE favorites (
    id INTEGER PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL
);

CREATE TABLE file_associations (
    id INTEGER PRIMARY KEY,
    extension TEXT NOT NULL UNIQUE,
    program_path TEXT NOT NULL
);
```

## 아키텍처 메모

- 파일 시스템 연산은 Rust에서 처리하고, 사용자 설정 데이터는 SQLite에 둔 구성이 현재 프로젝트의 경계입니다.
- 태그/즐겨찾기/파일 연결은 프론트엔드 SQL 접근이라 간단하지만, 추후 백엔드 경계 일원화가 필요할 수 있습니다.
- 현재 구현은 Windows 중심 경로 처리(`\`)를 전제로 합니다.
