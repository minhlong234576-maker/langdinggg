# JellyVale Slime — ASCII 3D Lightbox (Blender)

Bản dựng 3D thật của khung ASCII "JellyVale Slime" trong trang landing: một **hộp đèn cắt giấy nhiều lớp** (paper-cut lightbox) thay cho hiệu ứng ASCII phẳng.

- **File scene:** [`jellyvale_slime_lightbox.blend`](./jellyvale_slime_lightbox.blend) — 100+ object, tất cả có tiền tố `JVSL_`
- **Ảnh render:** [`renders/jellyvale_slime_lightbox_4x3.png`](./renders/jellyvale_slime_lightbox_4x3.png) (1600×1200), [`renders/jellyvale_slime_banner_16x9.png`](./renders/jellyvale_slime_banner_16x9.png) (1920×1080)
- **Ảnh web:** `public/media/jellyvale-slime-banner.jpg` (16:9, dùng trong `GALLERY_ITEMS` của `src/data/server.ts`) và `public/media/jellyvale-slime-lightbox.jpg` (4:3, dự phòng cho lightbox/OG image)

## Cấu trúc lớp (trục Y, camera ở +Y nhìn về −Y)

| Lớp | Y | Collection |
|---|---|---|
| Khung gỗ + vòm | −0.05 | `JVSL_Frame` |
| Cây cối / tinh thể tiền cảnh | −0.55 | `JVSL_Foreground` |
| Slime, mặt, vương miện, cape | −1.10 … −0.10 | `JVSL_Slime` |
| Đồi núi | −1.90 / −2.02 | `JVSL_Background` |
| Lâu đài | −2.05 | `JVSL_Background` |
| Trời, sao, trăng khuyết | −2.5 … −2.22 | `JVSL_Background` |
| Đèn area | +3.5 … | `JVSL_Lights` |

Khung: ngoài 7.8 × 5.85 m, khoảng trống vòm rộng x = ±3.293, z = −2.535 … 2.535. Phần tường phía trước được mở rộng 20 × 20 m để khi render 16:9 không có lớp nào "lọt" ra ngoài hộp.

## Camera

| Camera | Vị trí Y | Lens | Dùng cho |
|---|---|---|---|
| `JVSL_Camera_43` | 8.05 | 36 mm | ảnh 4:3 |
| `JVSL_Camera_169` | 12.85 | 42 mm | banner 16:9 (thấy trọn hộp đèn) |

Cả hai dùng `rotation_euler = (90°, 0, 180°)` và `scale.x = -1` để lật ngang, tránh ảnh bị soi gương.

## Dựng lại từ đầu

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' `
  --background --factory-startup `
  --python 'E:\new\langdinggg\blender\scripts\build_jvsl_lightbox.py'
```

Script sẽ tạo lại scene, lưu `.blend` và render cả hai tỉ lệ. Các script `scripts/fix_v*.py` là lịch sử tinh chỉnh (giữ lại để tham khảo), chạy sau khi đã có file `.blend`:

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' `
  --background 'E:\new\langdinggg\blender\jellyvale_slime_lightbox.blend' `
  --python 'E:\new\langdinggg\blender\scripts\fix_v10.py'
```

## Ghi chú kỹ thuật

- Engine `BLENDER_EEVEE_NEXT`, view transform `Standard`, exposure `0.5`, đổ bóng bật (raytracing).
- Mặt trăng là **mesh trăng khuyết thật** (cung ngoài R = 0.37 trừ cung lõm R = 0.33 lệch 0.16) + quầng sáng gradient alpha, nên không bị hiệu ứng "nhật thực" như khi chồng hai đĩa.
- Quầng sáng sau slime và quầng trăng dùng `Texture Coordinate → Vector Math (Length) → Map Range → Alpha` để mép mềm, không lộ viền đĩa.
- Compositor bloom của Blender 5.3 đổi API (`CompositorNodeGlare.glare_type` không còn) nên bloom chưa dùng; ánh sáng ấm hiện do emission + area light đảm nhiệm.
- File `.blend` mở được trực tiếp bằng Blender 5.3; Blender MCP add-on chỉ cần thiết khi muốn điều khiển scene qua agent.
