# Mascot Widget Component Guide

## 1. Mục tiêu

Tài liệu này hướng dẫn xây dựng một **Mascot Widget** cố định ở góc phải phía dưới màn hình, tương tự component đã phân tích.

Widget gồm 4 phần chính:

1. Container cố định theo viewport.
2. Mascot được render bằng `<canvas>`.
3. Bóng đổ phía dưới mascot bằng CSS.
4. Một vùng `<button>` trong suốt phủ lên mascot để xử lý click.

Kiến trúc tổng quát:

```text
MascotWidget
│
├── Fixed container
│   ├── Shadow
│   ├── Canvas
│   └── Transparent click area
│
└── SupportMenu / FeedbackMenu
```

Mục tiêu là giữ animation và interaction tách biệt:

- Canvas chỉ chịu trách nhiệm hiển thị animation.
- Button chịu trách nhiệm interaction.
- Container chịu trách nhiệm position.
- Menu hỗ trợ được quản lý độc lập.

---

## 2. HTML tham khảo

Cấu trúc ban đầu:

```html
<div
  data-tour="tour-mascot-widget"
  class="pointer-events-none fixed z-mascot h-[160px] w-[160px]"
>
  <div
    class="relative flex h-full w-full select-none flex-col items-center justify-end"
  >
    <div
      class="pointer-events-none absolute bottom-[28px] z-0 h-[10px] w-[60px] rounded-[100%] bg-black/20 blur-[4px] mix-blend-multiply"
    ></div>

    <canvas
      width="200"
      height="200"
      class="pointer-events-none relative z-10 h-[160px] w-[160px] object-contain drop-shadow-sm"
    ></canvas>

    <button
      type="button"
      aria-label="Mở menu hỗ trợ"
      class="pointer-events-auto absolute bottom-[28px] left-1/2 z-20 h-[92px] w-[80px] -translate-x-1/2 cursor-pointer rounded-[45%] bg-transparent"
    ></button>
  </div>
</div>
```

Điểm quan trọng:

- Outer container dùng `pointer-events-none`.
- Canvas dùng `pointer-events-none`.
- Button dùng `pointer-events-auto`.
- Nhờ đó mascot không chặn click ở các khu vực trong suốt xung quanh.

---

## 3. Cấu trúc component đề xuất

Nếu project dùng React:

```text
components/
└── MascotWidget/
    ├── MascotWidget.tsx
    ├── MascotCanvas.tsx
    └── mascot.types.ts
```

Nếu project hiện tại đã có convention khác thì giữ nguyên structure của project, không cần tạo thêm folder nếu không cần thiết.

Component nên chia trách nhiệm như sau:

### `MascotWidget`

Quản lý:

- vị trí widget;
- trạng thái mở/đóng menu;
- click;
- accessibility;
- responsive;
- animation offset của toàn widget nếu có.

### `MascotCanvas`

Quản lý:

- canvas reference;
- load animation;
- start animation;
- stop animation;
- cleanup khi component unmount.

---

## 4. MascotWidget.tsx

Ví dụ implementation:

```tsx
import { useState } from "react";
import MascotCanvas from "./MascotCanvas";

export default function MascotWidget() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      data-tour="tour-mascot-widget"
      className="pointer-events-none fixed z-[100] h-[160px] w-[160px]"
      style={{
        bottom: "calc(env(safe-area-inset-bottom, 0px) + 0px)",
        right: "calc(env(safe-area-inset-right, 0px) + 1rem)",
        willChange: "transform",
      }}
    >
      <div className="relative flex h-full w-full select-none flex-col items-center justify-end">
        <div className="pointer-events-none absolute bottom-[28px] z-0 h-[10px] w-[60px] rounded-[100%] bg-black/20 blur-[4px] mix-blend-multiply" />

        <MascotCanvas />

        <button
          type="button"
          aria-label="Mở menu hỗ trợ"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((value) => !value)}
          className="pointer-events-auto absolute bottom-[28px] left-1/2 z-20 h-[92px] w-[80px] -translate-x-1/2 cursor-pointer rounded-[45%] bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a1001f] focus-visible:ring-offset-2"
        />

        {isOpen && (
          <div className="pointer-events-auto absolute bottom-[132px] right-0 z-30">
            <SupportMenu />
          </div>
        )}
      </div>
    </div>
  );
}

function SupportMenu() {
  return (
    <div className="w-[220px] rounded-xl bg-white p-3 shadow-xl">
      <button
        type="button"
        className="w-full rounded-lg px-3 py-2 text-left hover:bg-gray-100"
      >
        Gửi phản hồi
      </button>
    </div>
  );
}
```

---

## 5. Vì sao outer container phải dùng `pointer-events-none`

Nếu chỉ đặt:

```tsx
<div className="fixed h-[160px] w-[160px]">
```

thì toàn bộ vùng `160 × 160` sẽ nằm phía trên UI bên dưới.

Ngay cả các pixel hoàn toàn trong suốt của mascot cũng có thể làm người dùng không click được button, link hoặc nội dung phía sau.

Giải pháp:

```css
pointer-events: none;
```

cho container và canvas.

Sau đó chỉ bật interaction trên vùng thực sự cần click:

```css
pointer-events: auto;
```

cho button.

Pattern:

```text
160 × 160 container
┌───────────────────────────────┐
│                               │
│          Canvas               │
│                               │
│        ┌──────────┐           │
│        │ invisible│           │
│        │  button  │           │
│        │ 80 × 92  │           │
│        └──────────┘           │
│          shadow               │
└───────────────────────────────┘
```

---

## 6. MascotCanvas.tsx

HTML cho thấy mascot được render bằng Canvas:

```html
<canvas width="200" height="200"></canvas>
```

Có thể triển khai bằng một trong các engine:

- Rive;
- Lottie canvas renderer;
- PixiJS;
- Spine;
- sprite sheet;
- Canvas 2D custom.

Nên giữ engine animation nằm bên trong `MascotCanvas` để `MascotWidget` không phụ thuộc implementation cụ thể.

Ví dụ component cơ bản:

```tsx
import { useEffect, useRef } from "react";

export default function MascotCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    return () => {};
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={200}
      height={200}
      className="pointer-events-none relative z-10 h-[160px] w-[160px] object-contain drop-shadow-sm"
    />
  );
}
```

---

# 7. Khuyến nghị dùng Rive

Nếu mascot cần:

- idle animation;
- vẫy tay;
- blink;
- hover reaction;
- click reaction;
- chuyển state;
- animation mượt;
- dung lượng tương đối nhỏ;

thì Rive là lựa chọn phù hợp.

Cài package:

```bash
npm install @rive-app/react-canvas
```

Ví dụ:

```tsx
import { useRive } from "@rive-app/react-canvas";

export default function MascotCanvas() {
  const { RiveComponent } = useRive({
    src: "/mascot/mascot.riv",
    autoplay: true,
  });

  return (
    <div className="pointer-events-none relative z-10 h-[160px] w-[160px]">
      <RiveComponent className="h-full w-full" />
    </div>
  );
}
```

Nếu file Rive có state machine:

```tsx
const { RiveComponent } = useRive({
  src: "/mascot/mascot.riv",
  stateMachines: "Mascot State Machine",
  autoplay: true,
});
```

Có thể dùng state machine cho:

```text
Idle
  │
  ├── hover ──> Hover
  │
  ├── click ──> Wave
  │
  └── open menu ──> Happy
```

---

# 8. Nếu dùng Lottie

Nếu designer cung cấp file `.json` hoặc `.lottie`, có thể dùng Lottie.

Ví dụ:

```bash
npm install lottie-web
```

```tsx
import { useEffect, useRef } from "react";
import lottie from "lottie-web";

export default function MascotCanvas() {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapperRef.current) {
      return;
    }

    const animation = lottie.loadAnimation({
      container: wrapperRef.current,
      renderer: "canvas",
      loop: true,
      autoplay: true,
      path: "/mascot/mascot.json",
    });

    return () => {
      animation.destroy();
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="pointer-events-none relative z-10 h-[160px] w-[160px]"
    />
  );
}
```

---

# 9. Nếu dùng sprite sheet

Nếu mascot là chuỗi frame PNG:

```text
mascot/
├── idle-01.png
├── idle-02.png
├── idle-03.png
...
└── idle-24.png
```

Có thể render bằng Canvas 2D.

Ví dụ đơn giản:

```tsx
import { useEffect, useRef } from "react";

const FRAME_COUNT = 24;
const FPS = 24;

export default function MascotCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const frames = Array.from({ length: FRAME_COUNT }, (_, index) => {
      const image = new Image();
      image.src = `/mascot/idle-${String(index + 1).padStart(2, "0")}.png`;
      return image;
    });

    let frameIndex = 0;
    let animationFrameId = 0;
    let previousTimestamp = 0;

    const frameDuration = 1000 / FPS;

    const render = (timestamp: number) => {
      if (timestamp - previousTimestamp >= frameDuration) {
        context.clearRect(0, 0, canvas.width, canvas.height);

        const frame = frames[frameIndex];

        if (frame.complete) {
          context.drawImage(frame, 0, 0, canvas.width, canvas.height);
        }

        frameIndex = (frameIndex + 1) % FRAME_COUNT;
        previousTimestamp = timestamp;
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={200}
      height={200}
      className="pointer-events-none relative z-10 h-[160px] w-[160px]"
    />
  );
}
```

---

# 10. Canvas resolution

Trong HTML:

```html
<canvas width="200" height="200" class="h-[160px] w-[160px]"></canvas>
```

Có hai kích thước khác nhau:

### Drawing buffer

```text
200 × 200
```

### CSS size

```text
160 × 160
```

Điều này cho phép canvas render với resolution cao hơn kích thước hiển thị.

Tuy nhiên với màn hình Retina nên cân nhắc `devicePixelRatio`.

Ví dụ:

```tsx
useEffect(() => {
  const canvas = canvasRef.current;

  if (!canvas) {
    return;
  }

  const displaySize = 160;
  const ratio = window.devicePixelRatio || 1;

  canvas.width = displaySize * ratio;
  canvas.height = displaySize * ratio;

  canvas.style.width = `${displaySize}px`;
  canvas.style.height = `${displaySize}px`;

  const context = canvas.getContext("2d");

  context?.scale(ratio, ratio);
}, []);
```

Nếu Rive/Lottie/PixiJS tự quản lý DPR thì không cần implement đoạn này thủ công.

---

# 11. Shadow

Không nên bake shadow vào animation nếu không cần thiết.

HTML hiện tại dùng một div riêng:

```tsx
<div className="absolute bottom-[28px] h-[10px] w-[60px] rounded-[100%] bg-black/20 blur-[4px] mix-blend-multiply" />
```

Ưu điểm:

- nhẹ;
- resize dễ;
- animation shadow độc lập;
- không cần designer export lại animation.

Có thể animate shadow khi mascot nhảy:

```tsx
style={{
  transform: `scaleX(${shadowScale})`,
  opacity: shadowOpacity,
}}
```

Ví dụ:

```text
Mascot đi lên
    ↓
Shadow nhỏ lại + nhạt hơn

Mascot đi xuống
    ↓
Shadow lớn hơn + đậm hơn
```

---

# 12. Click hit area

Không nên gắn `onClick` trực tiếp lên toàn bộ canvas.

Thay vào đó:

```tsx
<button
  type="button"
  aria-label="Mở menu hỗ trợ"
  className="pointer-events-auto absolute bottom-[28px] left-1/2 h-[92px] w-[80px] -translate-x-1/2 rounded-[45%] bg-transparent"
/>
```

Ưu điểm:

- accessibility tốt hơn;
- tab bằng keyboard được;
- có `aria-label`;
- focus ring rõ ràng;
- kiểm soát chính xác hit area;
- không block UI xung quanh.

---

# 13. Safe Area

Widget fixed ở bottom/right nên cần xử lý iPhone safe area.

Dùng:

```tsx
style={{
  bottom: "calc(env(safe-area-inset-bottom, 0px) + 0px)",
  right: "calc(env(safe-area-inset-right, 0px) + 1rem)",
}}
```

Nếu muốn mascot cách bottom thêm 16px:

```tsx
bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)"
```

---

# 14. Z-index

Nếu project dùng Tailwind custom layer:

```ts
zIndex: {
  mascot: "60",
  mascotMenu: "70",
}
```

Có thể dùng:

```tsx
className="z-mascot"
```

Nếu chưa có token thì dùng arbitrary value:

```tsx
className="z-[60]"
```

Nên tránh đặt `999999` trừ khi project thực sự cần.

Nên xác định layer convention:

```text
content        0
sticky         10
header         20
dropdown       30
modal          50
mascot         60
mascot menu    70
toast          80
```

---

# 15. Widget horizontal movement

HTML có:

```css
transform: translateX(-66.332px);
will-change: transform;
```

Điều này cho thấy toàn widget có thể được JS điều khiển vị trí.

State có thể là:

```tsx
const [offsetX, setOffsetX] = useState(0);
```

Sau đó:

```tsx
style={{
  transform: `translateX(${offsetX}px)`,
  willChange: "transform",
}}
```

Ví dụ:

```text
Default
translateX(0)

Menu mở
translateX(-64px)

Có floating action button khác
translateX(-80px)
```

---

# 16. Animation khi mở menu

Có thể dùng Framer Motion nếu project đã có dependency.

Không nên thêm dependency chỉ để animate một transform nhỏ nếu project chưa dùng.

CSS transition đơn giản:

```tsx
style={{
  transform: isOpen
    ? "translateX(-64px)"
    : "translateX(0px)",
  transition: "transform 250ms ease",
}}
```

Nếu Tailwind:

```tsx
className="transition-transform duration-300 ease-out"
```

---

# 17. Support Menu

Mascot nên tách khỏi nội dung menu.

Ví dụ:

```tsx
{isOpen && (
  <div className="pointer-events-auto absolute bottom-[132px] right-0">
    <MascotMenu onClose={() => setIsOpen(false)} />
  </div>
)}
```

Menu có thể gồm:

```text
┌──────────────────────────┐
│ 💬 Gửi phản hồi          │
├──────────────────────────┤
│ ❓ Trung tâm trợ giúp    │
├──────────────────────────┤
│ 🎧 Liên hệ hỗ trợ        │
└──────────────────────────┘
```

---

# 18. Đóng menu khi click bên ngoài

Có thể dùng document event listener:

```tsx
useEffect(() => {
  if (!isOpen) {
    return;
  }

  const handlePointerDown = (event: PointerEvent) => {
    const target = event.target as Node;

    if (!widgetRef.current?.contains(target)) {
      setIsOpen(false);
    }
  };

  document.addEventListener("pointerdown", handlePointerDown);

  return () => {
    document.removeEventListener("pointerdown", handlePointerDown);
  };
}, [isOpen]);
```

Cần đặt:

```tsx
const widgetRef = useRef<HTMLDivElement>(null);
```

---

# 19. Keyboard accessibility

Button mascot phải support:

```text
Tab
Enter
Space
```

Nếu dùng native `<button>`, browser đã hỗ trợ sẵn.

Nên có:

```tsx
aria-label="Mở menu hỗ trợ"
aria-expanded={isOpen}
aria-controls="mascot-support-menu"
```

Menu:

```tsx
<div
  id="mascot-support-menu"
  role="menu"
>
```

Nếu menu chỉ là một floating panel bình thường thì không nhất thiết phải dùng `role="menu"`; semantic HTML mặc định thường an toàn hơn.

---

# 20. Reduced Motion

Người dùng có thể bật:

```css
prefers-reduced-motion: reduce
```

Nên tôn trọng setting này.

Ví dụ:

```tsx
const media = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);
```

Nếu `true`:

- giảm animation;
- mascot có thể đứng yên;
- không thực hiện bounce liên tục.

CSS:

```css
@media (prefers-reduced-motion: reduce) {
  .mascot-motion {
    animation: none;
    transition: none;
  }
}
```

---

# 21. Responsive

Desktop:

```text
160 × 160
```

Mobile có thể giảm:

```text
120 × 120
```

Ví dụ Tailwind:

```tsx
className="
  h-[120px]
  w-[120px]
  md:h-[160px]
  md:w-[160px]
"
```

Canvas:

```tsx
className="
  h-[120px]
  w-[120px]
  md:h-[160px]
  md:w-[160px]
"
```

Click area cũng cần scale tương ứng.

---

# 22. Không để mascot che nội dung quan trọng

Mascot có thể che:

- chat button;
- floating cart;
- cookie consent;
- pagination;
- mobile navigation;
- form submit button.

Nên có cơ chế offset.

Ví dụ:

```tsx
type MascotWidgetProps = {
  bottomOffset?: number;
  rightOffset?: number;
  translateX?: number;
};
```

Implementation:

```tsx
export default function MascotWidget({
  bottomOffset = 0,
  rightOffset = 16,
  translateX = 0,
}: MascotWidgetProps) {
  return (
    <div
      style={{
        bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bottomOffset}px)`,
        right: `calc(env(safe-area-inset-right, 0px) + ${rightOffset}px)`,
        transform: `translateX(${translateX}px)`,
      }}
    >
      ...
    </div>
  );
}
```

---

# 23. Component API đề xuất

Không cần thiết kế API quá phức tạp.

Phiên bản đủ dùng:

```ts
export type MascotWidgetProps = {
  onOpen?: () => void;
  onClose?: () => void;
  bottomOffset?: number;
  rightOffset?: number;
  disabled?: boolean;
};
```

Nếu animation cần state:

```ts
export type MascotAnimationState =
  | "idle"
  | "wave"
  | "happy";
```

Không nên tạo state/abstraction mới nếu business requirement hiện tại chưa dùng.

---

# 24. Phiên bản hoàn chỉnh tham khảo

```tsx
import { useEffect, useRef, useState } from "react";
import MascotCanvas from "./MascotCanvas";

type MascotWidgetProps = {
  bottomOffset?: number;
  rightOffset?: number;
  disabled?: boolean;
};

export default function MascotWidget({
  bottomOffset = 0,
  rightOffset = 16,
  disabled = false,
}: MascotWidgetProps) {
  const widgetRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;

      if (!widgetRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  if (disabled) {
    return null;
  }

  return (
    <div
      ref={widgetRef}
      data-tour="tour-mascot-widget"
      className="pointer-events-none fixed z-[60] h-[160px] w-[160px] transition-transform duration-300 ease-out"
      style={{
        bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bottomOffset}px)`,
        right: `calc(env(safe-area-inset-right, 0px) + ${rightOffset}px)`,
        transform: isOpen
          ? "translateX(-64px)"
          : "translateX(0px)",
        willChange: "transform",
      }}
    >
      <div className="relative flex h-full w-full select-none flex-col items-center justify-end">
        <div className="pointer-events-none absolute bottom-[28px] z-0 h-[10px] w-[60px] rounded-[100%] bg-black/20 blur-[4px] mix-blend-multiply" />

        <MascotCanvas />

        <button
          type="button"
          aria-label={
            isOpen
              ? "Đóng menu hỗ trợ"
              : "Mở menu hỗ trợ"
          }
          aria-expanded={isOpen}
          aria-controls="mascot-support-panel"
          onClick={() => setIsOpen((value) => !value)}
          className="pointer-events-auto absolute bottom-[28px] left-1/2 z-20 h-[92px] w-[80px] -translate-x-1/2 cursor-pointer rounded-[45%] bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a1001f] focus-visible:ring-offset-2"
        />

        {isOpen && (
          <div
            id="mascot-support-panel"
            className="pointer-events-auto absolute bottom-[130px] right-0 z-30 w-[220px] rounded-xl bg-white p-3 shadow-xl"
          >
            <button
              type="button"
              className="w-full rounded-lg px-3 py-2 text-left transition-colors hover:bg-gray-100"
            >
              Gửi phản hồi
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
```

---

# 25. Integration

Trong layout chính:

```tsx
export default function AppLayout() {
  return (
    <>
      <MainContent />

      <MascotWidget />
    </>
  );
}
```

Nên mount mascot ở level layout cao thay vì nằm sâu trong từng page.

Ví dụ:

```text
App
└── Layout
    ├── Header
    ├── Main
    ├── Footer
    ├── ToastProvider
    └── MascotWidget
```

Mascot nhờ đó:

- không bị remount mỗi lần đổi route;
- animation không restart liên tục;
- giữ được trạng thái menu nếu cần;
- position luôn nhất quán.

---

# 26. Nếu dùng Next.js

Mascot có interaction và canvas nên component phải là client component:

```tsx
"use client";
```

Ví dụ:

```tsx
"use client";

export default function MascotWidget() {
  ...
}
```

Nếu thư viện animation phụ thuộc browser API như `window`, `document`, WebGL thì cần đảm bảo không chạy trong SSR.

---

# 27. Performance

Các nguyên tắc:

### Không rerender canvas theo React state liên tục

Không nên:

```tsx
setFrame(frame + 1);
```

mỗi animation frame.

Điều này gây React rerender 30–60 lần/giây.

Animation nên chạy trực tiếp:

```js
requestAnimationFrame(...)
```

hoặc để animation engine quản lý.

### Cleanup animation

Luôn:

```js
cancelAnimationFrame(...)
```

hoặc:

```js
animation.destroy()
```

khi unmount.

### Lazy load asset

Mascot animation có thể load sau khi page chính đã render.

Ví dụ:

```tsx
const MascotWidget = lazy(
  () => import("./MascotWidget")
);
```

Chỉ cần áp dụng nếu bundle của mascot đủ lớn để đáng tối ưu.

---

# 28. Asset strategy

Nên đặt asset theo convention hiện tại của project.

Ví dụ:

```text
public/
└── mascot/
    └── mascot.riv
```

hoặc:

```text
src/assets/
└── mascot/
    └── mascot.json
```

Không hardcode asset URL từ third-party nếu không cần.

Không embed base64 asset lớn trực tiếp trong source code.

---

# 29. Styling

Các kích thước lấy từ component gốc:

| Thành phần | Kích thước |
|---|---:|
| Container | 160 × 160 px |
| Canvas display | 160 × 160 px |
| Canvas buffer | 200 × 200 px |
| Click area | 80 × 92 px |
| Shadow | 60 × 10 px |
| Shadow bottom | 28 px |
| Widget right | 16 px |

Đây là starting point, có thể tinh chỉnh theo mascot thật.

---

# 30. Layer

Thứ tự:

```text
z-0
Shadow

z-10
Canvas

z-20
Invisible click button

z-30
Support menu
```

Nhờ đó:

```text
Support Menu
     ↑
Clickable Area
     ↑
Mascot
     ↑
Shadow
```

---

# 31. Testing checklist

## Visual

- [ ] Mascot nằm đúng góc phải dưới.
- [ ] Mascot không bị crop.
- [ ] Shadow nằm đúng dưới chân.
- [ ] Canvas không bị blur.
- [ ] Kích thước desktop đúng.
- [ ] Kích thước mobile đúng.
- [ ] Widget không che navigation.
- [ ] Widget không che floating button khác.

## Interaction

- [ ] Click đúng vùng cơ thể mascot.
- [ ] Click vùng trong suốt không bị chặn.
- [ ] Click mascot mở menu.
- [ ] Click lại đóng menu.
- [ ] Click ngoài widget đóng menu.
- [ ] Button hoạt động bằng Enter.
- [ ] Button hoạt động bằng Space.
- [ ] Focus ring hiển thị khi keyboard navigation.

## Animation

- [ ] Idle animation chạy.
- [ ] Animation không restart khi rerender không liên quan.
- [ ] Animation cleanup khi unmount.
- [ ] Không leak `requestAnimationFrame`.
- [ ] Không leak event listener.
- [ ] CPU usage hợp lý khi tab đang active.

## Responsive

- [ ] iPhone safe area.
- [ ] Android.
- [ ] Desktop.
- [ ] Tablet.
- [ ] Browser zoom 125%.
- [ ] Browser zoom 150%.

---

# 32. DevTools debugging

Để xác định canvas engine của một website có sẵn:

```js
const canvas = document.querySelector(
  '[data-tour="tour-mascot-widget"] canvas'
);
```

Search trong Sources:

```text
rive
@rive-app
lottie
bodymovin
pixi
PIXI
spine
requestAnimationFrame
drawImage
getContext
```

Dấu hiệu Rive:

```js
new rive.Rive(...)
```

Dấu hiệu Lottie:

```js
lottie.loadAnimation({
  renderer: "canvas",
});
```

Dấu hiệu PixiJS:

```js
new PIXI.Application(...)
```

Dấu hiệu custom Canvas:

```js
const ctx = canvas.getContext("2d");

requestAnimationFrame(render);
```

---

# 33. Recommendation

Nếu làm mới component này:

```text
React
  +
Tailwind CSS
  +
Rive
```

là stack phù hợp nếu mascot có animation phức tạp.

Architecture:

```text
                    App Layout
                        │
                        ▼
                  MascotWidget
                        │
          ┌─────────────┼─────────────┐
          │             │             │
          ▼             ▼             ▼
       Shadow      MascotCanvas    Hit Area
                        │             │
                        ▼             ▼
                       Rive         Button
                                      │
                                      ▼
                                Support Menu
```

Không để animation engine quản lý business interaction.

Nên giữ:

```text
Animation
    ≠
Interaction
    ≠
Positioning
```

Tách ba phần này giúp component dễ bảo trì, thay animation engine và mở rộng chức năng sau này.

---

# 34. Acceptance Criteria

Component được xem là hoàn thành khi:

1. Mascot fixed ở góc phải dưới.
2. Safe area hoạt động trên mobile.
3. Mascot render bằng Canvas/Rive/Lottie phù hợp asset thực tế.
4. Canvas không trực tiếp nhận pointer event.
5. Có transparent native button làm hit area.
6. Widget không block interaction của UI phía sau.
7. Có shadow riêng bằng CSS.
8. Click mascot mở/đóng support panel.
9. Có keyboard accessibility.
10. Animation cleanup đúng.
11. Không gây rerender React theo từng animation frame.
12. Responsive desktop/mobile.
13. Có thể thay animation asset mà không cần sửa logic menu.
