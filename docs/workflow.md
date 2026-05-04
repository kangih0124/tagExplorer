# 개발 워크플로

## 문서 목적

이 문서는 과거 Phase 기록이 아니라, 지금 이 저장소를 어떻게 읽고 수정하면 되는지에 대한 운영 가이드입니다.

## 추천 작업 순서

1. `README.md`로 사용자 관점 기능 범위를 확인합니다.
2. `docs/architecture.md`로 레이어 경계와 데이터 흐름을 확인합니다.
3. 변경 대상이 UI인지 Rust인지 DB인지 먼저 나눕니다.
4. 기능 수정 후 관련 문서를 함께 갱신합니다.

## 변경 지점 가이드

### UI 변경

- 목록, 검색, 포커스, 패널, 컨텍스트 메뉴 수정은 대부분 `src/App.tsx`에서 시작합니다.
- 디렉토리 탐색 로직은 `src/hooks/useDirectory.ts`를 확인합니다.
- 검색 로직은 `src/hooks/useSearch.ts`를 확인합니다.
- 즐겨찾기 로직은 `src/hooks/useFavorites.ts`를 확인합니다.
- 태그 필터 로직은 `src/hooks/useTagFilter.ts`를 확인합니다.
- 태그 관련 UI는 `src/TagPopover.tsx`, `src/TagFilter.tsx`를 먼저 확인합니다.
- 컨텍스트 메뉴는 `src/ContextMenu.tsx`, 파일 연결 팝오버는 `src/AssocPopover.tsx`를 확인합니다.
- 유틸리티 함수(포맷팅, 경로 축약)는 `src/utils.ts`에 있습니다.
- 스타일 변경은 `src/App.css`에서 확인합니다.

### Rust 변경

- 파일 탐색, 검색, README, 파일 실행은 `src-tauri/src/explorer.rs`에서 수정합니다.
- 캐시 정책은 `src-tauri/src/cache.rs`에서 관리합니다.
- 앱 초기화와 DB 마이그레이션은 `src-tauri/src/lib.rs`에서 관리합니다.

### SQLite 변경

- 스키마 변경이 있으면 `src-tauri/src/lib.rs`의 migration에 추가합니다.
- 프론트엔드 SQL 호출부는 `src/tags.ts`, `src/favorites.ts`, `src/fileAssoc.ts`에 나뉘어 있으며, DB 인스턴스는 `src/db.ts`에서 싱글턴으로 관리됩니다.

## 문서 업데이트 규칙

- 사용자 경험이 바뀌면 `README.md`를 먼저 갱신합니다.
- 구조나 책임 경계가 바뀌면 `docs/architecture.md`를 갱신합니다.
- 완료 여부와 운영 메모는 `docs/project-status.md`에 반영합니다.
- 실제 장애 사례가 생기면 `docs/troubleshooting.md`에 누적합니다.

## 작업 시 주의점

- 현재 구현은 Windows 경로 포맷을 전제로 합니다.
- 검색은 파일 내용 검색이 아니라 이름 검색입니다.
- 태그/즐겨찾기/파일 연결은 프론트엔드가 SQLite에 직접 접근합니다.
- 디렉토리 캐시는 TTL 5초 기준이라 즉시 반영이 필요한 작업은 캐시 영향을 고려해야 합니다.

## 권장 검증

- 경로 이동, 검색, README 표시가 정상 동작하는지 확인
- 리스트/그리드 뷰 전환 및 각 뷰에서 키보드 네비게이션 확인
- 태그 추가/삭제 후 필터 바와 목록이 갱신되는지 확인
- 즐겨찾기 추가/삭제와 F1 동작 확인
- 파일 더블클릭 시 기본 프로그램 또는 지정 프로그램이 실행되는지 확인
- 창 크기 변경 후 앱 재시작 시 크기/위치가 복원되는지 확인
- 패널 포커스 이동 시 테두리 강조가 정상 표시되는지 확인
