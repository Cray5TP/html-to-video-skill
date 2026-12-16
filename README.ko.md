<p align="center"><img src="assets/hero.ko.png" alt="HTML 파일 하나로 정확한 MP4 하나. 3개 영상 모두 fps × 초 프레임 수 일치." width="100%"></p>

<h1 align="center">🎬 영상 3개 모두<br>fps × 초 와 똑같은 프레임 수로 나왔어요</h1>

<h3 align="center">Claude가 애니메이션을 HTML 파일 하나로 쓰면, 74줄짜리 CLI가 프레임 단위로 정확한 MP4로 렌더해요.<br>1080p30 예제 3개를 재고, 같은 페이지의 화면 녹화와 비교한 결과예요.</h3>

<br>

<table align="center"><tr>
<td align="center" width="33%"><h2>🎞️ 3 / 3</h2><b>프레임 수 = fps × 초</b><br><sub>1920x1080에서 120, 150, 120프레임</sub></td>
<td align="center" width="33%"><h2>⏱️ 1.2–1.7초</h2><b>1080p30 영상 1초 렌더에</b><br><sub>브라우저 시작·인코딩 포함</sub></td>
<td align="center" width="33%"><h2>🔁 3 / 3</h2><b>두 번 렌더해도 똑같아요</b><br><sub>화면 녹화는 0 / 3</sub></td>
</tr></table>

<p align="center"><a href="#-설치">🚀 설치</a> · <a href="#-결과">📊 결과</a> · <a href="#%EF%B8%8F-동작-방식">⚙️ 동작 방식</a> · <a href="README.md">🇺🇸 English</a></p>

<p align="center">
  <img src="assets/kinetic-title.gif" alt="글자 모션 제목 예제" width="32%">
  <img src="assets/bar-chart.gif" alt="막대 그래프 예제" width="32%">
  <img src="assets/logo-reveal.gif" alt="로고 공개 예제" width="32%">
</p>
<p align="center"><sub><a href="examples/"><code>examples/</code></a>의 파일 3개를 <code>capture.mjs</code>로 렌더했어요 (GIF는 MP4를 줄인 사본이에요).</sub></p>

## 🌱 처음이라면

웹 페이지는 움직일 수 있어요. 글자가 미끄러져 들어오고, 차트가 자라고, 로고가 나타나요. 이 프로젝트는 그런 움직이는 웹 페이지를 보통 영상 파일(MP4)로 바꿔 줘요. 화면 녹화는 페이지를 실시간으로 찍기 때문에 컴퓨터가 얼마나 바빴는지에 따라 결과가 달라져요. 여기서는 대신 페이지에게 "정확히 0.033초일 때 모습은?", "0.067초일 때는?" 하고 차례로 물어요. 그 답을 그림으로 저장해 이어 붙여 영상을 만드니까 서두르거나 빠뜨리는 일이 없어요. Claude Code(AI 코딩 도우미)의 "스킬"이라서, 애니메이션을 부탁하면 페이지를 쓰고 영상으로 만들어 줘요. 영상 프로그램을 배우지 않고 짧은 애니메이션 제목이나 차트가 필요한 사람에게 맞아요. **3 / 3**은 예시 영상 세 개가 모두 정확한 프레임 수로 나왔다는 뜻이에요(초당 30프레임 4초 영상이면 딱 120프레임).

> [!TIP]
> **바로 해 보려면** `node capture.mjs examples/logo-reveal.html out/logo.mp4` 를 실행하거나, 스킬을 설치하고 Claude Code에게 *"Launch Day라고 쓰인 4초짜리 제목 애니메이션을 MP4로 렌더해 줘"* 라고 말해 보세요.

<p align="center"><img src="assets/flow.gif" alt="프레임마다 seek(t), 스크린샷, ffmpeg로 전달" width="88%"></p>

## 전후 비교

<p align="center"><img src="assets/before-after.ko.png" alt="전후 비교" width="100%"></p>

같은 막대 그래프 페이지를 실시간 화면 녹화(왼쪽)와 `capture.mjs` 렌더(오른쪽)로 만들어, 같은 시각 네 곳의 프레임을 뽑았어요. 녹화는 프레임 수와 길이가 페이지의 fps × 초와 다르고, 렌더는 정확히 150프레임이에요. `python analysis/before_after.py`로 다시 만들어요.

## 🤔 왜 만들었나요

웹 애니메이션은 보통 실제 시계로 돌아가요. `requestAnimationFrame`, CSS 트랜지션, 타이머가 그래요. 이걸 화면 녹화하면 영상의 길이·프레임 속도·내용이 컴퓨터가 얼마나 바빴는지에 따라 달라져요. 여기서는 페이지를 순수 함수 `seek(t)`로 만들고, 렌더러가 `t = 0, 1/30, 2/30, ...`를 차례로 넣어 한 장씩 스크린샷을 찍어요. 실시간으로 도는 건 아무것도 없어요.

Claude Code와 잘 맞아요. 모델이 HTML/SVG/CSS 파일 하나를 쓰고, 스틸 이미지로 확인하고, 고치고, 렌더까지 편집기 없이 끝낼 수 있어요.

| 기능 | 설명 |
|---|---|
| 🧩 **페이지 약속** | `window.META = {w, h, fps, dur}` 와 `window.seek(t)` (Promise 가능) |
| 🖼️ `--still t out.jpg` | 한 장만 약 1초에 확인해요. 렌더 전에 먼저 보세요 |
| 🎞️ `out.mp4` | H.264 yuv420p crf 16, `fps × dur` 프레임 |
| 🔊 `--audio a.wav` | 소리 합치기 (AAC 256k) |
| 🔭 `--scale 2` | 1920x1080 페이지를 3840x2160으로 |
| ✂️ `--end s` | 앞쪽 몇 초만 렌더 |
| 🧠 `skills/html-to-video/SKILL.md` | Claude Code용 약속·명령·점검·흔한 실수 |

## 🚀 설치

<p align="center"><img src="assets/terminal.gif" alt="스틸, 전체 렌더, ffprobe 프레임 수, META 없는 페이지의 오류" width="88%"></p>

```sh
git clone https://github.com/Cray5TP/html-to-video-skill
cd html-to-video-skill
npm install && npx playwright install chromium
npm link                                   # 선택: `html-to-video` 명령을 PATH에 올려요
cp -r skills/html-to-video ~/.claude/skills/   # Windows: %USERPROFILE%\.claude\skills\ (또는 $CLAUDE_CONFIG_DIR/skills)
```

Node 18 이상과 PATH에 있는 `ffmpeg`/`ffprobe`가 필요해요. 그다음:

```sh
node capture.mjs examples/bar-chart.html out/bar-chart.mp4
node capture.mjs examples/bar-chart.html --still 3 out/still.jpg
node capture.mjs page.html out.mp4 --audio music.wav --end 3 --scale 2
```

## 📊 결과

예제 3개(4초, 5초, 4초), 1920x1080, 30 fps예요. 각각 `capture.mjs`로 두 번 렌더했고, Playwright `recordVideo`로 같은 페이지(`?live` rAF 루프)를 실시간으로 두 번 녹화했어요. 프레임 수는 `ffprobe -count_frames`, 비교는 `ffmpeg -f framemd5`로 했어요. AMD Ryzen 9 7950X3D(32스레드), Windows, Node 26, Playwright 1.66, 2026-12-14에 쟀어요. 원본 수치: [`analysis/results.json`](analysis/results.json).

| 예제 | 필요한 프레임 | `capture.mjs` 프레임 | 영상 1초당 렌더 시간(초) | 화면 녹화 |
|---|--:|--:|--:|---|
| `kinetic-title` | 120 | **120** | 1.74 | 120프레임, 25 fps, 4.8초 |
| `bar-chart` | 150 | **150** | 1.22 | 131프레임, 25 fps, 5.2초 |
| `logo-reveal` | 120 | **120** | 1.31 | 109프레임, 25 fps, 4.4초 |

- **프레임 수 정확: 3개 중 3개.** 모든 렌더가 `fps × dur` 프레임이고 크기도 맞고, 두 번 렌더하면 프레임이 하나도 다르지 않아요(디코딩한 모든 프레임의 md5).
- **녹화는 구조상 맞을 수 없어요.** 프레임 속도가 25 fps로 고정이고 길이는 실제 시계를 따라가요. 30 fps 타임라인에 올리면(`ffmpeg fps=30`) **똑같은 프레임이 24, 26, 24개** 겹쳐요. `capture.mjs` 결과는 0, 1, 6개인데, 애니메이션 끝에서 일부러 멈춘 구간이에요.
- **솔직히 말하면 녹화도 부드러웠어요.** 제 실행에서는 프레임 간격이 빠진 곳이 없었고(모든 간격 40 ms) 멈춘 프레임도 없었어요. 예제 3개 모두, 그리고 32스레드를 전부 바쁘게 만든 상태의 `kinetic-title` 녹화도 같았어요. 차이는 부드러움이 아니라 정확성과 재현성이에요.
- **비용:** 부하가 걸리면 렌더는 실시간보다 느려요. 모든 코어가 바쁠 때 `kinetic-title`은 영상 1초에 2.99초가 걸렸고, 그래도 똑같은 120프레임이 나왔어요.

<table><tr>
<td width="50%"><img src="assets/fig1.ko.png" alt="그림 1 렌더 시간"><br><sub><b>그림 1</b> 1080p30 영상 1초를 렌더하는 시간: 1.22~1.74초, 모든 코어가 바쁘면 2.99초.</sub></td>
<td width="50%"><img src="assets/fig2.ko.png" alt="그림 2 프레임 수"><br><sub><b>그림 2</b> 필요한 프레임 대비 결과: capture.mjs 120/150/120, 녹화 120/131/109.</sub></td>
</tr><tr>
<td><img src="assets/fig3.ko.png" alt="그림 3 중복 프레임"><br><sub><b>그림 3</b> 30 fps 타임라인의 완전 중복 프레임: 0/1/6 대 24/26/24.</sub></td>
<td><img src="assets/fig4.ko.png" alt="그림 4 재현성"><br><sub><b>그림 4</b> 같은 페이지를 두 번 렌더: capture.mjs는 3개 모두 동일, 녹화는 0개.</sub></td>
</tr></table>

**좋은 값과 나쁜 값:** "나온 프레임 수"는 "원한 프레임 수"(초당 프레임 x 초)와 정확히 같아야 해요. 다르면 영상의 타이밍이 틀어진 거예요. "두 번 돌려도 같음"은 전부여야 하고, 매번 같은 영상이 나온다는 뜻이에요. 렌더 속도는 낮을수록 좋아요. 영상 1초에 1.2~1.7초 일하면 짧은 영상에는 충분해요. 화면 녹화 열은 비교용이에요. 프레임 수와 길이가 페이지가 요구한 값에서 벗어나고 같은 프레임이 반복돼요.

다시 재 보기: `npm run bench` (약 2분). 테스트: `npm test`.

## ⚙️ 동작 방식

1. 헤드리스 Chromium에서 페이지를 열고, `window.META`와 `window.seek`를 기다리고, `document.fonts.ready`를 기다린 뒤 뷰포트를 `META.w x META.h`로 맞춰요.
2. 프레임 `f`가 `0 ... round(dur × fps) - 1`일 때 `await seek(f / fps)` 하고 JPEG(품질 95) 스크린샷을 찍어요.
3. JPEG를 `ffmpeg`(`libx264`, crf 16, yuv420p, faststart)로 흘려 보내요. 입력 속도를 `fps`로 지정하니 시간은 구조상 정확해요.
4. 필요하면 소리를 합쳐요. `--scale n`은 장치 배율이라 1920x1080 레이아웃을 `n`배 화소로 찍어요.

약속이 없는 페이지는 종료 코드 1과 함께 이유를 알려 줘요(`capture: the page must define window.META = {w, h, fps, dur} and window.seek(t). Not found.`). 이 동작도 테스트가 있어요.

## 🛠️ 바꿔 쓰기

- 인코더 설정은 `capture.mjs`의 `spawn` 한 곳(`-crf`, `-preset`, `-pix_fmt`)에서 바꿔요.
- 직접 만든 페이지를 `examples/`에 넣으세요. `analysis/bench.mjs` 위쪽에 예제 이름 목록이 있어요.
- 스킬 파일은 그냥 Markdown이에요. 자기 스타일에 맞게 규칙을 고치세요.

## ⚠️ 한계

- 한 대의 컴퓨터에서 작은 예제 3개만 쟀고, 실행마다 시간이 달라요(만드는 동안 같은 예제가 영상 1초당 1.26, 1.61, 1.74초로 나온 적이 있어요).
- 화면 녹화는 Playwright 헤드리스 `recordVideo`(VP8, 25 fps)예요. OBS나 GPU 캡처는 결과가 다를 수 있어요.
- 글자는 시스템 글꼴(`Segoe UI`, 없으면 `system-ui`/Arial)로 그려서 운영체제마다 글자 모양이 달라요. 똑같이 나오게 하려면 글꼴 파일을 함께 넣으세요.
- 프레임은 H.264 이전에 JPEG(품질 95)라서 무손실은 아니에요.
- 페이지 안의 `<video>`와 오디오는 `seek(t)`를 따르지 않아요. 4K(`--scale 2`)는 동작하지만 재 보지는 않았어요.
- 테스트는 1초짜리 렌더만 확인해요. 전체 길이 렌더는 벤치마크 스크립트가 확인해요.

## 📖 용어 풀이

- **MP4 / H.264 / yuv420p / crf / AAC**: 흔한 영상 파일, 그림을 줄이는 방식(H.264), 거의 모든 플레이어가 아는 색 형식(yuv420p), 화질 다이얼(crf, 낮을수록 화질이 좋고 파일이 커요), 소리 형식(AAC)이에요.
- **프레임 / fps / dur**: 프레임은 영상의 정지 그림 한 장, fps는 초당 프레임 수, dur은 초 단위 길이예요. 그래서 30 fps에 4초면 120프레임이에요.
- **1080p30 / 1920x1080 / 4K**: 영상 크기(픽셀, 점 수)와 속도예요. 1080p30은 초당 30프레임의 선명한 화면이고, 4K는 픽셀이 4배예요.
- **프레임 정확(frame-exact)**: 프레임의 수와 타이밍이 요청한 그대로라는 뜻이에요.
- **HTML / SVG / CSS / 자바스크립트**: 웹 페이지를 이루는 언어들이에요. 구조, 그림, 꾸밈, 동작을 맡아요.
- **`requestAnimationFrame` / 실제 시계 / 실시간**: 실제 시계를 따라가는 웹 애니메이션이에요. 컴퓨터가 바쁘면 끊길 수 있어요.
- **`seek(t)` / `window.META`**: 여기서 페이지가 갖춰야 할 두 가지예요. `META`는 크기·속도·길이를 알리고, `seek(t)`는 시간 t의 모습을 정확히 보여 줘요.
- **순수 함수**: 같은 입력이면 늘 같은 출력을 내는 것이라서, 다시 돌려도 같은 영상이 나와요.
- **헤드리스 브라우저 / Chromium / Playwright**: 창 없이 돌리는 브라우저, Chrome 뒤의 오픈소스 엔진, 그리고 그걸 조종하는 도구예요.
- **스크린샷 / JPEG**: 페이지를 찍은 그림이에요. 흔한 압축 형식이고 품질 95는 높은 편이에요.
- **파이프(pipe)**: 중간에 파일을 저장하지 않고 한 프로그램의 출력을 다른 프로그램에 바로 넘기는 거예요.
- **ffmpeg / ffprobe / mux / PATH**: 무료 영상 프로그램, 그 측정 도구, 소리와 영상 합치기, 그리고 컴퓨터가 프로그램을 찾는 위치 목록이에요.
- **장치 배율(`--scale`)**: 페이지 픽셀 하나에 실제 픽셀 몇 개를 줄지예요. 2면 영상이 가로세로 두 배가 돼요.
- **Node / npm**: 브라우저 밖에서 자바스크립트를 돌리는 프로그램과 그 추가 기능 설치기예요.
- **CLI / 스킬**: 명령으로 쓰는 도구, 그리고 Claude Code가 일하는 법을 배우려고 불러오는 지침 폴더예요.
- **Claude Code**: Anthropic의 AI 코딩 도우미예요.
- **화면 녹화 / VP8 / `recordVideo`**: 화면을 실시간으로 찍는 것, 그 영상 형식, 그리고 Playwright의 녹화 기능이에요.
- **md5 / framemd5**: 데이터의 짧은 지문이에요. 프레임마다 지문을 비교하면 두 영상이 같은지 알 수 있어요.
- **중복 프레임 / 누락 프레임 / 멈춘 프레임**: 같은 그림이 연달아 나오는 것, 빠진 프레임, 얼어붙은 그림이에요.
- **무손실(lossless)**: 저장해도 품질이 줄지 않는 거예요. 이 영상은 무손실이 아니에요.
- **테스트(`npm test`)**: 코드를 자동으로 점검하는 검사예요.

## ⭐ 도움이 됐다면

저장소에 별을 눌러 주시고, 잘못 렌더된 페이지가 있으면 이슈로 알려 주세요.

## 📄 라이선스

MIT
