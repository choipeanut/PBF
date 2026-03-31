# PBF Simulation (CPU, JavaScript)

3D Position Based Fluids 시뮬레이터의 1차 마일스톤 구현입니다.

## 실행

```bash
npm run start:web
```

브라우저에서 `http://localhost:5173`를 열면 됩니다.

- `Backend`: `GPU (WebGPU)` 또는 `CPU (PBF)`
- `Render`: `Surface` 또는 `Points`

참고:
- GPU 백엔드는 WebGPU 지원 브라우저에서 동작합니다.
- 고성능 GPU(예: GeForce 5080급) 환경에서 많은 입자 수(`gpuParticleCount`)에 유리합니다.

## 검증

```bash
npm run validate:all
```

## 컨트롤

- `Pause`: 일시정지/재개
- `Step`: 1스텝 실행
- `Reset`: 초기 입자 배치로 복원

## 구현 범위 (TASK_BREAKDOWN 대응)

- Step 1: 아키텍처/모듈 구조 확정
- Step 2: `SimulationConfig`, `ParticleState`, `SceneFactory`
- Step 3: `SpatialHash` 이웃 탐색
- Step 4: `KernelFunctions` (Poly6, Spiky Gradient)
- Step 5: 밀도 계산
- Step 6: 람다 계산
- Step 7: 델타 포지션 보정
- Step 8: 전체 PBF 솔버 루프
- Step 9: 축 정렬 박스 경계 + 댐핑
- Step 10: 속도 업데이트
- Step 11: 브라우저 점 렌더링 테스트 씬
- Step 12: 디버그 메트릭/패널, pause/step/reset

## 주의

- 안정성/디버깅 우선 구현입니다.
- 성능 최적화(SIMD, 워커 분리, GPU)는 아직 포함하지 않았습니다.
