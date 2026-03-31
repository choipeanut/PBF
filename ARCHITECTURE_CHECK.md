# Architecture Check (CPU + GPU + Surface)

요청한 아키텍처 규칙 준수 여부 점검표입니다.

## 1) Solver / Rendering 분리

- Solver:
  - CPU: `src/sim/PBFSolver.js`
  - GPU: `src/sim/GPUSimulationApp.js` (compute simulation backend)
- Rendering:
  - `src/render/Renderer.js`
  - `src/render/PointRenderer.js`
  - `src/render/SurfaceRenderer.js`
  - `src/render/Projection.js`

시뮬레이션 스텝 로직과 렌더링 로직은 분리되어 있으며, 렌더러는 입자 상태를 읽기만 합니다.

## 2) 하드코딩 상수 최소화 / 설정화

주요 파라미터는 `src/sim/SimulationConfig.js`에서 관리합니다.

- 공통: `dt`, `substeps`, `gravity`, `smoothingRadius`, `boundaryDamping` 등
- CPU PBF: `solverIterations`, `lambdaEpsilon`, `xsphViscosity`, `deltaRelaxation` 등
- GPU backend: `gpuStiffness`, `gpuViscosity`, `gpuReadbackEverySteps`, `gpuParticleCount` 등

## 3) 모듈 구조 확장성

- 기존 CPU 경로(`SimulationApp`)는 유지
- 신규 GPU 경로(`GPUSimulationApp`) 추가
- 런타임 백엔드 선택은 `src/app/browserMain.js`에서만 담당
- 렌더 모드는 `Renderer.setRenderMode()`로 전환

즉, 기존 모듈 계약을 깨지 않고 백엔드/렌더 옵션이 추가된 형태입니다.
