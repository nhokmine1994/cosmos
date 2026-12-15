# COSMOS – INTERACTIVE GALAXY SIMULATOR

## PRODUCT REQUIREMENTS & UI/UX SPECIFICATION

**Phiên bản:** 1.1  
**Trạng thái:** Development Specification  
**Loại sản phẩm:** Interactive 3D Galaxy Exploration & Simulation  
**Nền tảng:** Web Application  
**Ưu tiên:** Desktop  
**Ngôn ngữ:** Tiếng Việt / English

---

# 1. TỔNG QUAN DỰ ÁN

## 1.1. Giới thiệu

COSMOS là ứng dụng khám phá và mô phỏng vũ trụ trong không gian 3D, tập trung vào thiên hà Milky Way.

Ứng dụng cho phép người dùng tự do di chuyển, quan sát, tương tác với các thiên thể, tạo hệ sao và trải nghiệm những hiện tượng vũ trụ thông qua giao diện trực quan.

COSMOS không hướng đến việc trở thành phần mềm nghiên cứu thiên văn chuyên sâu. Sản phẩm ưu tiên trải nghiệm thị giác, sự tự do trong thao tác và cảm giác người dùng đang thực sự khám phá một không gian vũ trụ rộng lớn.

## 1.2. Triết lý sản phẩm

Bốn nguyên tắc cốt lõi:

1. **Explore Freely:** Tự do khám phá, không bị giới hạn bởi các bước hướng dẫn cứng nhắc.
2. **Visual First:** Hình ảnh, không gian và hiệu ứng tạo cảm giác đắm chìm.
3. **Easy Interaction:** Mọi thao tác dễ hiểu, dễ tiếp cận và phản hồi nhanh.
4. **Flexible Experience:** Người dùng có thể thay đổi góc nhìn, tốc độ, môi trường và cách tương tác theo ý muốn.

## 1.3. Mục tiêu

- Xây dựng thiên hà 3D có thể khám phá tự do.
- Tạo trải nghiệm tương tác trực quan với các thiên thể.
- Cho phép người dùng tạo và tùy chỉnh hệ sao.
- Cung cấp các hiệu ứng mô phỏng vũ trụ sinh động.
- Tối ưu giao diện để không làm gián đoạn trải nghiệm.
- Hỗ trợ mở rộng các tính năng mô phỏng trong tương lai.

---

# 2. ĐỊNH HƯỚNG THIẾT KẾ UI/UX

## 2.1. Phong cách thiết kế

Định hướng giao diện:

- Dark Space Interface.
- Minimalist Futuristic.
- Cinematic 3D Experience.
- Glassmorphism có kiểm soát.
- Typography hiện đại, dễ đọc.
- Hiệu ứng chuyển động mềm mại.

Không sử dụng quá nhiều bảng điều khiển, đường viền, biểu tượng hoặc thông tin kỹ thuật xuất hiện cùng lúc.

Không gian vũ trụ phải là thành phần chiếm diện tích lớn nhất trên màn hình.

## 2.2. Nguyên tắc bố cục

Tỷ lệ không gian tham khảo:

- 75–85%: Không gian mô phỏng 3D.
- 15–25%: Các thành phần điều khiển và thông tin.

Các bảng chức năng phải hỗ trợ:

- Thu gọn.
- Mở rộng.
- Ẩn hoàn toàn.
- Hiển thị theo ngữ cảnh.
- Ghi nhớ trạng thái hiển thị.
- Di chuyển vị trí khi phù hợp.

Không cố định toàn bộ giao diện theo một bố cục cứng nhắc.

## 2.3. Nguyên tắc tương tác

Mỗi thao tác cần có phản hồi trực quan.

Ví dụ:

- Chọn ngôi sao: Hiệu ứng nhận diện và bảng thông tin xuất hiện.
- Di chuyển camera: Không gian phản hồi mượt mà.
- Phóng to: Đối tượng được hiển thị chi tiết hơn.
- Tua thời gian: Chuyển động thiên thể thay đổi tương ứng.
- Tạo hành tinh: Hành tinh xuất hiện trực tiếp trong không gian 3D.
- Đóng bảng: Không gian mô phỏng tự động mở rộng.

Ưu tiên thao tác trực tiếp trên đối tượng thay vì bắt người dùng tìm kiếm chức năng trong nhiều menu.

---

# 3. FULLSCREEN EXPERIENCE – TRẢI NGHIỆM TOÀN MÀN HÌNH

## 3.1. Mục tiêu

COSMOS ưu tiên trải nghiệm Immersive Fullscreen.

Khi người dùng truy cập website, ứng dụng hiển thị màn hình chào và đề nghị kích hoạt chế độ toàn màn hình trước khi bắt đầu khám phá.

Fullscreen là lựa chọn được khuyến nghị, không phải điều kiện bắt buộc để sử dụng ứng dụng.

## 3.2. Quy trình khởi chạy

1. Người dùng truy cập website.
2. Hiển thị màn hình chào COSMOS.
3. Hiển thị thông báo đề nghị sử dụng chế độ toàn màn hình.
4. Người dùng lựa chọn:
   - ENTER COSMOS: Đồng ý vào chế độ toàn màn hình.
   - CONTINUE WINDOWED: Tiếp tục sử dụng chế độ cửa sổ.
5. Nếu đồng ý, ứng dụng gọi Fullscreen API trực tiếp từ thao tác nhấn nút.
6. Sau khi kích hoạt thành công, chuyển sang Galaxy Explorer.
7. Nếu trình duyệt từ chối hoặc không hỗ trợ, tự động sử dụng chế độ cửa sổ và thông báo nhẹ.

Không được tự động ép người dùng vào Fullscreen khi chưa có thao tác chủ động.

## 3.3. Thiết kế màn hình chào

Các thành phần:

- Logo COSMOS.
- Hình nền thiên hà 3D động.
- Hiệu ứng ánh sáng và chuyển động nhẹ.
- Tiêu đề: ENTER THE UNIVERSE.
- Mô tả: Explore the galaxy beyond your imagination.
- Nút ENTER COSMOS.
- Nút CONTINUE WINDOWED.

Yêu cầu:

- Giao diện tối giản.
- Không xuất hiện các bảng điều khiển kỹ thuật.
- Không hiển thị quá nhiều thông tin.
- Nút điều khiển rõ ràng.
- Có thể bỏ qua hiệu ứng giới thiệu.

## 3.4. Quy tắc Fullscreen

- Fullscreen phải được kích hoạt bằng thao tác chủ động của người dùng.
- Khi nhấn ESC hoặc thoát Fullscreen, ứng dụng tiếp tục hoạt động bình thường.
- Có nút bật lại Fullscreen trong giao diện.
- Không yêu cầu xác nhận lại khi chuyển module.
- Ghi nhớ lựa chọn giao diện trong phiên hoặc tùy chọn người dùng.
- Không tự động gọi lại Fullscreen sau khi người dùng chủ động thoát.
- Không làm mất trạng thái mô phỏng khi thoát Fullscreen.

Lưu ý kỹ thuật: Trình duyệt có thể giới hạn khả năng kích hoạt Fullscreen theo chính sách tương tác người dùng. Không được giả định rằng một lựa chọn đã lưu có thể tự động cấp lại quyền Fullscreen trong lần truy cập tiếp theo.

## 3.5. Trải nghiệm sau khi vào ứng dụng

- Không gian mô phỏng chiếm toàn bộ vùng hiển thị.
- Không hiển thị thanh cuộn trang.
- Các bảng chức năng xuất hiện theo yêu cầu.
- Không làm tràn giao diện khỏi màn hình.
- Hỗ trợ chuyển đổi giữa Fullscreen và Windowed Mode.

---

# 4. CẤU TRÚC CHỨC NĂNG

COSMOS gồm 5 khu vực chính:

1. Galaxy Explorer.
2. Object Inspector.
3. Simulation Control.
4. Creation Studio.
5. Personal Workspace.

## 4.1. Galaxy Explorer – Không gian khám phá

Đây là giao diện chính và quan trọng nhất.

Khi vào ứng dụng, người dùng được đưa đến không gian thiên hà 3D.

Yêu cầu:

- Hiển thị thiên hà Milky Way.
- Di chuyển camera tự do.
- Phóng to và thu nhỏ.
- Xoay, nghiêng và thay đổi góc nhìn.
- Lựa chọn đối tượng trực tiếp.
- Chuyển nhanh đến các khu vực trong thiên hà.
- Hiệu ứng chiều sâu không gian.
- Ẩn toàn bộ giao diện để trải nghiệm toàn màn hình.

### Điều khiển camera

Hỗ trợ:

| Thao tác   | Chức năng                              |
| ---------- | -------------------------------------- |
| Chuột trái | Xoay góc nhìn                          |
| Chuột phải | Di chuyển không gian quan sát          |
| Con lăn    | Zoom                                   |
| WASD       | Di chuyển                              |
| Q / E      | Di chuyển theo trục đứng               |
| Shift      | Tăng tốc                               |
| F          | Tập trung đối tượng                    |
| ESC        | Đóng bảng hoặc thoát thao tác hiện tại |

Cho phép tùy chỉnh phím điều khiển trong Settings.

Trên thiết bị cảm ứng:

- Một ngón tay: Xoay.
- Hai ngón tay: Zoom và di chuyển.
- Chạm đối tượng: Chọn.
- Nhấn giữ: Hiện tùy chọn tương tác.

### Chế độ camera

- Free Camera: Di chuyển tự do.
- Follow Camera: Theo dõi đối tượng.
- Orbit Camera: Xoay quanh đối tượng.
- Cinematic Camera: Góc nhìn tự động.
- Top View: Quan sát từ trên xuống.
- Side View: Quan sát theo mặt phẳng ngang.

## 4.2. Object Inspector – Bảng thông tin

Khi chọn một thiên thể, bảng thông tin xuất hiện ở cạnh phải.

Thông tin:

- Tên đối tượng.
- Hình ảnh hoặc mô hình 3D.
- Loại thiên thể.
- Kích thước tương đối.
- Khoảng cách.
- Thông số cơ bản.
- Mô tả ngắn.

Chức năng:

- Focus: Tập trung camera.
- Follow: Theo dõi chuyển động.
- Orbit: Quan sát xung quanh.
- Compare: So sánh đối tượng.
- Details: Xem thêm thông tin.
- Bookmark: Lưu yêu thích.

Bảng phải có thể thu gọn và không che khuất quá nhiều không gian mô phỏng.

## 4.3. Simulation Control – Điều khiển mô phỏng

Thanh điều khiển đặt phía dưới màn hình.

Các chức năng:

- Play / Pause.
- Tăng tốc thời gian.
- Giảm tốc thời gian.
- Trở về tốc độ mặc định.
- Tua đến thời điểm mong muốn.
- Đặt lại mô phỏng.
- Bật/tắt quỹ đạo.
- Bật/tắt hiệu ứng chuyển động.

Tốc độ thời gian phải có các mức thiết lập nhanh và chế độ tùy chỉnh.

Không bắt người dùng phải mở Settings để thực hiện thao tác thường xuyên.

## 4.4. Creation Studio – Không gian kiến tạo

Cho phép người dùng tự tạo và chỉnh sửa các đối tượng trong vũ trụ.

Các loại đối tượng:

- Star.
- Planet.
- Moon.
- Asteroid.
- Comet.
- Star System.
- Black Hole.
- Nebula.

### Quy trình tạo

1. Chọn loại đối tượng.
2. Chọn vị trí trong không gian.
3. Tùy chỉnh hình thức.
4. Tùy chỉnh thông số cơ bản.
5. Xác nhận tạo.
6. Đối tượng xuất hiện trực tiếp trong không gian 3D.

### Khả năng tùy chỉnh

Đối với hành tinh:

- Kích thước.
- Màu sắc.
- Chất liệu bề mặt.
- Khí quyển.
- Vệ tinh.
- Tốc độ quay.
- Quỹ đạo.

Đối với ngôi sao:

- Kích thước.
- Màu sắc.
- Độ sáng.
- Hiệu ứng phát sáng.
- Số lượng hành tinh đi kèm.

Hỗ trợ chỉnh sửa, nhân bản và xóa đối tượng sau khi tạo.

## 4.5. Personal Workspace – Không gian cá nhân

Cho phép người dùng:

- Lưu mô phỏng.
- Lưu vị trí camera.
- Lưu đối tượng yêu thích.
- Lưu hệ sao tự tạo.
- Khôi phục phiên làm việc.
- Xuất và nhập cấu hình mô phỏng.

---

# 5. HỆ THỐNG ĐIỀU KHIỂN

## 5.1. Floating Toolbar

Thanh công cụ nổi xuất hiện ở cạnh trái hoặc vị trí phù hợp.

Các nhóm chức năng:

- Explore.
- Search.
- Create.
- Layers.
- Effects.
- Settings.

Toolbar hỗ trợ:

- Chế độ chỉ hiển thị icon.
- Chế độ mở rộng có tên chức năng.
- Thu gọn hoàn toàn.
- Hiển thị tooltip khi di chuột.

## 5.2. Context Menu

Khi nhấn chuột phải vào một đối tượng, hiển thị menu ngữ cảnh.

Ví dụ:

- Focus on Object.
- Follow Object.
- View Details.
- Compare.
- Duplicate.
- Edit.
- Delete.

Menu thay đổi theo loại đối tượng và trạng thái lựa chọn.

## 5.3. Search & Navigation

Tìm kiếm thiên thể theo tên hoặc loại.

Hỗ trợ:

- Gợi ý kết quả khi nhập.
- Hiển thị kết quả gần đúng.
- Chuyển camera đến đối tượng.
- Lịch sử tìm kiếm.
- Danh sách đối tượng phổ biến.

Không bắt buộc người dùng phải biết tọa độ thiên văn.

## 5.4. Layer Management

Cho phép bật/tắt các lớp hiển thị:

- Stars.
- Planets.
- Nebulae.
- Galaxies.
- Black Holes.
- Orbits.
- Labels.
- Grid.
- Constellations.

Có nút Reset Layers để khôi phục thiết lập mặc định.

## 5.5. Undo / Redo

Các thao tác chỉnh sửa trong Creation Studio hỗ trợ:

- Undo.
- Redo.
- Reset.
- Duplicate.

Các thao tác xóa quan trọng phải có bước xác nhận.

---

# 6. VISUAL EXPERIENCE – TRẢI NGHIỆM HÌNH ẢNH

## 6.1. Galaxy Rendering

Yêu cầu:

- Thiên hà có cấu trúc xoắn ốc.
- Các nhánh thiên hà có chiều sâu.
- Trung tâm thiên hà có độ sáng nổi bật.
- Phân bố sao có sự khác biệt về mật độ.
- Có tinh vân và cụm sao.
- Có hiệu ứng bụi vũ trụ.
- Có khả năng thay đổi góc quan sát.

Không sử dụng mô hình thiên hà dạng đĩa phẳng đơn giản.

## 6.2. Planet Rendering

Hành tinh cần có:

- Bề mặt 3D.
- Ánh sáng và bóng đổ.
- Hiệu ứng khí quyển.
- Texture.
- Vòng quay.
- Vệ tinh nếu có.
- Hiệu ứng đám mây nếu phù hợp.

## 6.3. Space Effects

Các hiệu ứng:

- Star Glow.
- Bloom.
- Nebula Particles.
- Cosmic Dust.
- Light Trails.
- Atmosphere Glow.
- Lens Effects.

Cho phép bật/tắt từng nhóm hiệu ứng.

Không lạm dụng Bloom và Glow khiến hình ảnh bị cháy sáng.

## 6.4. Cinematic Experience

Khi mở ứng dụng:

- Camera xuất hiện trong không gian.
- Thiên hà được hiển thị từ góc nhìn tổng thể.
- Có chuyển động camera nhẹ.
- Hiệu ứng xuất hiện mềm mại.
- Người dùng có thể bỏ qua phần giới thiệu ngay lập tức.

Cung cấp Cinematic Mode để tự động tạo các hành trình khám phá.

---

# 7. UI/UX REQUIREMENTS

## 7.1. Thứ tự ưu tiên

1. Khả năng thao tác.
2. Tính trực quan.
3. Độ mượt.
4. Tính nhất quán.
5. Hiệu ứng hình ảnh.
6. Mật độ thông tin khoa học.

## 7.2. Responsive Design

Desktop là nền tảng ưu tiên.

Tablet cần có giao diện điều khiển thích ứng.

Mobile cung cấp chế độ khám phá rút gọn. Creation Studio có thể chưa cần hỗ trợ đầy đủ ở phiên bản đầu.

## 7.3. Animation & Transition

Mọi chuyển đổi giao diện cần mềm mại:

- Panel mở/đóng.
- Camera chuyển đến đối tượng.
- Đối tượng được chọn.
- Menu xuất hiện.
- Chuyển chế độ camera.
- Chuyển chế độ mô phỏng.

Không sử dụng animation quá dài hoặc gây chậm thao tác.

## 7.4. Performance UX

- Có chỉ báo tải dữ liệu.
- Có thông báo khi không tải được đối tượng.
- Có chế độ giảm hiệu ứng.
- Có thiết lập chất lượng đồ họa.
- Không để bảng điều khiển làm giảm đáng kể FPS.
- Ưu tiên chuyển động ổn định.
- Tự động giảm chi tiết khi GPU quá tải.

---

# 8. KIẾN TRÚC KỸ THUẬT

## 8.1. Technology Stack

**Frontend:**

- React.
- TypeScript.
- Vite.
- Tailwind CSS.

**3D Engine:**

- Three.js.
- React Three Fiber.
- Drei.
- GLSL Shaders.

**Simulation:**

- JavaScript / TypeScript.
- Web Workers.
- NumPy / SciPy khi cần xử lý phía Python.

**Backend:**

- Python.
- FastAPI.

**Storage:**

- JSON.
- IndexedDB.
- SQLite khi cần quản lý dữ liệu có cấu trúc.

## 8.2. Kiến trúc module

Tách thành các module độc lập:

- GalaxyEngine.
- CameraController.
- ObjectManager.
- StarSystemManager.
- PlanetRenderer.
- ParticleSystem.
- PhysicsEngine.
- TimelineController.
- CreationStudio.
- LayerManager.
- UIManager.
- SaveManager.
- AssetManager.

Không viết toàn bộ chức năng trong một file hoặc một component lớn.

## 8.3. Sơ đồ kiến trúc

```mermaid
flowchart TB
    A["COSMOS APPLICATION"]
    A --> B["React UI"]
    A --> C["3D Galaxy Engine"]
    A --> D["Simulation Controller"]

    B --> E["Explorer / Inspector"]
    B --> F["Timeline / Settings"]

    C --> G["Galaxy Renderer"]
    C --> H["Star & Planet Renderer"]
    C --> I["Camera / Navigation"]

    D --> J["Gravity Engine"]
    D --> K["Orbital Mechanics"]
    D --> L["Collision Engine"]

    J --> M["Physics Core"]
    K --> M
    L --> M

    M <--> N["Scientific Data Layer"]
    N --> O["NASA / Gaia / Catalogs"]
    N --> P["Local Data Storage"]
```

## 8.4. Nguyên tắc kiến trúc

- Tách UI khỏi logic mô phỏng.
- Tách dữ liệu khỏi thành phần hiển thị.
- Có thể thay đổi renderer mà không viết lại toàn bộ ứng dụng.
- Các module giao tiếp thông qua interface rõ ràng.
- Không phụ thuộc bắt buộc vào API bên ngoài để khởi chạy.
- Có dữ liệu mặc định để trải nghiệm khi mất kết nối Internet.

---

# 9. DỮ LIỆU KHOA HỌC

Sử dụng các nguồn dữ liệu thiên văn uy tín:

- ESA Gaia: https://www.cosmos.esa.int/gaia
- NASA Open APIs: https://api.nasa.gov/
- NASA Exoplanet Archive: https://exoplanetarchive.ipac.caltech.edu/

Phân loại dữ liệu:

- Observed: Dữ liệu quan sát thực tế.
- Derived: Dữ liệu tính toán từ quan sát.
- Simulated: Dữ liệu mô phỏng hoặc giả định.

Không cần biến mọi thông tin khoa học thành nội dung phức tạp trên giao diện.

Thông tin chuyên sâu chỉ xuất hiện khi người dùng chủ động mở rộng.

---

# 10. CẤU TRÚC THƯ MỤC

```text
COSMOS/
│
├── public/
│   ├── assets/
│   │   ├── textures/
│   │   ├── models/
│   │   ├── environments/
│   │   └── icons/
│   └── data/
│
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes/
│   │   └── providers/
│   │
│   ├── components/
│   │   ├── toolbar/
│   │   ├── panels/
│   │   ├── controls/
│   │   ├── dialogs/
│   │   └── overlays/
│   │
│   ├── engine/
│   │   ├── GalaxyEngine.ts
│   │   ├── CameraController.ts
│   │   ├── Renderer.ts
│   │   ├── ParticleSystem.ts
│   │   └── SceneManager.ts
│   │
│   ├── entities/
│   │   ├── Star/
│   │   ├── Planet/
│   │   ├── Moon/
│   │   ├── Nebula/
│   │   └── BlackHole/
│   │
│   ├── simulation/
│   │   ├── PhysicsEngine.ts
│   │   ├── OrbitEngine.ts
│   │   ├── TimelineEngine.ts
│   │   └── SimulationManager.ts
│   │
│   ├── features/
│   │   ├── explorer/
│   │   ├── inspector/
│   │   ├── creation-studio/
│   │   ├── search/
│   │   ├── layers/
│   │   └── workspace/
│   │
│   ├── data/
│   ├── hooks/
│   ├── stores/
│   ├── services/
│   ├── styles/
│   ├── types/
│   └── utils/
│
├── docs/
├── tests/
├── package.json
└── README.md
```

---

# 11. LỘ TRÌNH PHÁT TRIỂN

## Phase 1 – Visual Foundation

**Mục tiêu:** Xây dựng không gian thiên hà 3D.

- Khởi tạo dự án.
- Dựng Scene 3D.
- Tạo thiên hà xoắn ốc.
- Xây dựng hệ thống camera.
- Điều khiển chuột và bàn phím.
- Tạo giao diện chính.
- Màn hình chào và Fullscreen.

**Kết quả:** Người dùng có thể bay tự do trong thiên hà 3D.

## Phase 2 – Interaction System

**Mục tiêu:** Hoàn thiện thao tác.

- Chọn đối tượng.
- Focus Camera.
- Follow Camera.
- Context Menu.
- Search.
- Object Inspector.
- Layer Management.

**Kết quả:** Người dùng có thể tương tác trực tiếp với các đối tượng.

## Phase 3 – Simulation System

**Mục tiêu:** Xây dựng khả năng mô phỏng.

- Hệ thống hành tinh.
- Quỹ đạo.
- Timeline.
- Play/Pause.
- Điều chỉnh tốc độ.
- Mô phỏng trọng lực cơ bản.
- Tương tác nhiều thiên thể.

**Kết quả:** Người dùng có thể thử nghiệm các hệ sao.

## Phase 4 – Creation Studio

**Mục tiêu:** Cho phép kiến tạo.

- Tạo hành tinh.
- Tạo ngôi sao.
- Tạo hệ sao.
- Chỉnh sửa đối tượng.
- Nhân bản.
- Xóa.
- Undo/Redo.

**Kết quả:** Người dùng có thể xây dựng vũ trụ của riêng mình.

## Phase 5 – Visual Polish & Optimization

**Mục tiêu:** Hoàn thiện trải nghiệm.

- Tối ưu đồ họa.
- Hoàn thiện hiệu ứng.
- Cinematic Mode.
- Responsive UI.
- Save/Load.
- Kiểm tra hiệu năng.
- Kiểm tra lỗi.

**Kết quả:** COSMOS phiên bản 1.0.

---

# 12. TIÊU CHÍ NGHIỆM THU MVP

- [ ] Có màn hình chào COSMOS.
- [ ] Có lựa chọn kích hoạt Fullscreen.
- [ ] Có chế độ Windowed.
- [ ] Thoát Fullscreen không làm mất phiên mô phỏng.
- [ ] Có thể bật lại Fullscreen.
- [ ] Hiển thị được thiên hà 3D.
- [ ] Camera di chuyển tự do.
- [ ] Zoom mượt.
- [ ] Có thể chọn và theo dõi thiên thể.
- [ ] Có bảng thông tin đối tượng.
- [ ] Có thể bật/tắt các lớp hiển thị.
- [ ] Có thanh điều khiển thời gian.
- [ ] Có ít nhất một hệ sao tương tác được.
- [ ] Có thể tạo và chỉnh sửa hành tinh.
- [ ] Có thể lưu và khôi phục mô phỏng.
- [ ] Có thể ẩn giao diện để xem toàn màn hình.
- [ ] Có chế độ giảm chất lượng đồ họa.
- [ ] Không có lỗi nghiêm trọng khi di chuyển camera hoặc chuyển đổi chức năng.

---

# 13. QUY TẮC PHÁT TRIỂN

Đây là các nguyên tắc bắt buộc trong suốt quá trình xây dựng.

1. Không hy sinh trải nghiệm người dùng để bổ sung các chức năng khoa học không cần thiết.
2. Không để giao diện che khuất không gian mô phỏng.
3. Không bắt người dùng thực hiện quá nhiều bước cho một thao tác đơn giản.
4. Mọi tính năng mới phải có mục đích sử dụng rõ ràng.
5. Không xây dựng bảng điều khiển phức tạp khi có thể thay thế bằng thao tác trực tiếp.
6. Các tính năng nâng cao phải có thể ẩn đi.
7. Không để animation ảnh hưởng đến tốc độ thao tác.
8. Ưu tiên tối ưu hiệu năng trên GPU phổ thông.
9. Luôn duy trì khả năng mở rộng module.
10. Mọi tính năng phải được kiểm tra thực tế trước khi xem là hoàn thành.

---

# 14. ĐỊNH NGHĨA THÀNH CÔNG

COSMOS không được đánh giá bằng số lượng tính năng hay độ phức tạp của các công thức vật lý.

Thành công được đánh giá qua trải nghiệm:

- Người dùng mở ứng dụng và lập tức muốn khám phá.
- Người dùng hiểu cách điều khiển mà không cần đọc hướng dẫn dài.
- Không gian 3D đủ đẹp để tạo cảm giác đắm chìm.
- Các thao tác phản hồi nhanh và tự nhiên.
- Người dùng cảm thấy mình có quyền kiểm soát không gian mô phỏng.
- Người dùng có thể tự tạo ra những trải nghiệm khác nhau.

## Tuyên ngôn sản phẩm

**"Don't just observe the universe. Explore it, interact with it, and create your own."**

**COSMOS – Your Universe, Your Exploration.**
