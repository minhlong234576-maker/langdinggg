export interface Landmark3D {
  id: 'overview' | 'world-tree' | 'sky-airship' | 'beacon-plaza'
  label: string
  title: string
  coordinates: string
  summary: string
  image: string
  cameraPos: [number, number, number]
  targetPos: [number, number, number]
}

export type LightingPreset = 'aurora' | 'sunset' | 'dawn'

export interface AdminMember {
  id: string
  step: string
  nodeName: string
  handle: string
  editionLabel: string
  role: string
  specialty: string
  styleNote: string
  bio: string
  accentHex: string
  portrait: string
  alt: string
  shelfPos: [number, number, number]
}

export interface CodexTab {
  id: string
  label: string
  headline: string
  description: string
  highlights: Array<{ label: string; value: string; note: string }>
}

export interface GalleryItem {
  id: string
  title: string
  caption: string
  location: string
  image: string
  alt: string
}

export interface StoryChapter {
  id: string
  step: string
  landmarkId: Landmark3D['id']
  lighting: LightingPreset
  chapterLabel: string
  title: string
  body: string
  coordinates: string
  metricLabel: string
  metricValue: string
  image: string
  imageAlt: string
  prerenderImage: string
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'chuong-1',
    step: '01',
    landmarkId: 'overview',
    lighting: 'aurora',
    chapterLabel: 'Đảo Nổi',
    title: 'Thế giới hoa anh đào giữa mây trời.',
    body: 'Xây dựng thị trấn mơ ước, bay cùng khinh khí cầu và đồng hành 20.0 TPS trên cả PC lẫn điện thoại.',
    coordinates: 'X: 16020 · Y: 87 · Z: 5895',
    metricLabel: 'Nền tảng',
    metricValue: 'Java & Bedrock',
    image: '/media/spawn-plaza.jpg',
    imageAlt: 'Quảng trường trung tâm JellyVale lúc hoàng hôn với đèn lồng và khinh khí cầu',
    prerenderImage: '/media/prerender/hero-overview.jpg',
  },
  {
    id: 'chuong-2',
    step: '02',
    landmarkId: 'world-tree',
    lighting: 'dawn',
    chapterLabel: 'Đại Thụ',
    title: 'Nơi tán hoa phát sáng suốt đêm dài.',
    body: 'Bước qua rễ cây cổ thụ để ngắm hàng trăm ngọn đèn lồng ẩn trong vòm lá hồng và dòng cánh hoa rơi bất tận.',
    coordinates: 'X: 16180 · Y: 66 · Z: 5944',
    metricLabel: 'Biểu tượng',
    metricValue: 'Đại Thụ Cổ Đại',
    image: '/media/world-sakura-tree.jpg',
    imageAlt: 'Đại thụ hoa anh đào khổng lồ phát sáng giữa bầu trời đêm JellyVale',
    prerenderImage: '/media/prerender/hero-world-tree.jpg',
  },
  {
    id: 'chuong-3',
    step: '03',
    landmarkId: 'sky-airship',
    lighting: 'sunset',
    chapterLabel: 'Khinh Khí Cầu',
    title: 'Hạm đội khinh khí cầu rẽ mây hoàng hôn.',
    body: 'Cất cánh lên độ cao 125 để phóng tầm mắt qua toàn bộ rừng anh đào, lâu đài hồng và thánh điện giữa hồ sương mù.',
    coordinates: 'X: 16131 · Y: 125 · Z: 5834',
    metricLabel: 'Độ cao',
    metricValue: 'Y: 125 Tầng Mây',
    image: '/media/sky-airships.jpg',
    imageAlt: 'Các khinh khí cầu hoa anh đào lơ lửng trên cao trong ánh hoàng hôn vàng',
    prerenderImage: '/media/prerender/hero-sky-airship.jpg',
  },
  {
    id: 'chuong-4',
    step: '04',
    landmarkId: 'beacon-plaza',
    lighting: 'aurora',
    chapterLabel: 'Quảng Trường',
    title: 'Ánh sáng Beacon dẫn lối mọi người chơi.',
    body: 'Từ tia sáng quảng trường trung tâm, lập Team sinh tồn, mở cửa hàng giao thương và lưu giữ từng công trình bền vững.',
    coordinates: 'X: 911 · Y: 91 · Z: 289',
    metricLabel: 'Ổn định',
    metricValue: '20.0 TPS Liên Tục',
    image: '/media/aurora-night.jpg',
    imageAlt: 'Bầu trời đêm bắc cực quang soi bóng xuống quảng trường và tháp anh đào',
    prerenderImage: '/media/prerender/hero-beacon-plaza.jpg',
  },
]

export interface SidebarSectionItem {
  id: string
  step: string
  label: string
}

export type AcousticHubZoneId =
  | 'overview'
  | 'acoustic-stage'
  | 'plaza'
  | 'tea-house'
  | 'shop'
  | 'utility'
  | 'spawn-gate'

export interface AcousticHubZone {
  id: AcousticHubZoneId
  step: string
  label: string
  title: string
  joinCta: string
  coordinates: string
  summary: string
  cameraPos: [number, number, number]
  targetPos: [number, number, number]
}

export const ACOUSTIC_HUB_ZONES: AcousticHubZone[] = [
  {
    id: 'overview',
    step: '01',
    label: 'Toàn cảnh',
    title: 'Chào mừng đến với JellyVale Acoustic Hub',
    joinCta: 'Vào máy chủ ngay hôm nay — cùng bạn bè xây thị trấn mơ ước và tận hưởng đêm nhạc hoa anh đào!',
    coordinates: 'Java 1.21+ & Bedrock',
    summary:
      'Quần thể kiến trúc Nhật Bản cổ điển kết hợp phòng trà acoustic, mái chùa nhiều tầng uốn cong, 16 cây hoa anh đào 3D và hai hồ hoa súng đối xứng.',
    cameraPos: [13.5, 10.2, 14.5],
    targetPos: [0, 1.2, -0.8],
  },
  {
    id: 'acoustic-stage',
    step: '02',
    label: 'Sân khấu Acoustic',
    title: 'Sân Khấu Acoustic & Đại Sảnh 3 Tầng',
    joinCta: 'Ghé Discord nhận địa chỉ kết nối và cùng tụ họp quẩy nhạc mỗi tối cuối tuần tại sân khấu trung tâm!',
    coordinates: 'Trung tâm phía Bắc',
    summary:
      'Sân khấu 3 bậc với phông nền kính tím-hồng-magenta phát sáng, Jukebox, Note Block và đại sảnh mái Nhật 3 tầng phía Bắc.',
    cameraPos: [4.2, 3.8, 2.2],
    targetPos: [0, 1.1, -5.2],
  },
  {
    id: 'plaza',
    step: '03',
    label: 'Quảng trường',
    title: 'Quảng Trường Bát Giác & Đài Phun Nước',
    joinCta: 'Tham gia cộng đồng JellyVale để lập Team sinh tồn và bắt đầu hành trình ngay tại quảng trường anh đào!',
    coordinates: 'Tâm quảng trường',
    summary:
      'Quảng trường trung tâm lát đá bát giác, đài phun nước hoa anh đào, ghế gỗ nghỉ chân và Lầu ngắm hoa đối xứng phía Đông Bắc.',
    cameraPos: [6.8, 4.8, 7.2],
    targetPos: [0, 0.5, 0],
  },
  {
    id: 'tea-house',
    step: '04',
    label: 'Khu Trà Đạo',
    title: 'Trà Thất Nhật Bản 2 Tầng',
    joinCta: 'Mời bạn bè vào chơi cùng — dừng chân thưởng trà, trò chuyện và chill nhẹ sau giờ học và làm việc!',
    coordinates: 'Phân khu phía Đông',
    summary:
      'Phòng trà mái Nhật 2 tầng phía Đông với quầy trà, ấm nước, bàn ghế tatami, cửa sổ giấy shoji và hiên gỗ ấm ánh đèn lồng.',
    cameraPos: [1.5, 4.4, 5.8],
    targetPos: [6.8, 0.9, 0],
  },
  {
    id: 'shop',
    step: '05',
    label: 'Khu Cửa Hàng',
    title: 'Phố Giao Thương & Cửa Hàng',
    joinCta: 'Gia nhập ngay để mở cửa hàng riêng, trao đổi vật phẩm tự do và chinh phục bảng xếp hạng kinh tế!',
    coordinates: 'Phân khu phía Tây',
    summary:
      'Khu giao dịch mái Nhật 2 tầng phía Tây gồm 4 quầy trao đổi vật phẩm, rương kho, kệ sách và đèn nốt nhạc treo.',
    cameraPos: [-1.5, 4.4, 5.8],
    targetPos: [-6.8, 0.9, 0],
  },
  {
    id: 'utility',
    step: '06',
    label: 'Cổng Warp',
    title: 'Khu Tiện Ích & Cổng Warp Tím',
    joinCta: 'Bước qua cổng dịch chuyển để khám phá các vùng đất sinh tồn rộng lớn trên cả PC lẫn điện thoại!',
    coordinates: 'Phân khu Tây Bắc',
    summary:
      'Cổng Warp Crying Obsidian phát sáng tím phía Tây Bắc cùng 3 bệ NPC (Warp, Nhiệm vụ, Hỗ trợ) và bệ Hologram trung tâm.',
    cameraPos: [-2.2, 4.6, -1.4],
    targetPos: [-7.4, 0.9, -7.2],
  },
  {
    id: 'spawn-gate',
    step: '07',
    label: 'Cổng Spawn & Hồ',
    title: 'Cổng Spawn Nhật Bản & Hồ Hoa Súng',
    joinCta: 'Cánh cổng JellyVale luôn rộng mở — vào Discord ngay để nhận hướng dẫn tham gia trong 30 giây!',
    coordinates: 'Lối vào phía Nam',
    summary:
      'Cổng chào mái 2 tầng treo chuông phía Nam mở ra đại lộ đèn lồng Tōrō giữa hai hồ hoa súng có cầu gỗ vòng cung.',
    cameraPos: [8.2, 5.6, 14.8],
    targetPos: [0, 0.7, 6.2],
  },
]

export const SIDEBAR_ITEMS: SidebarSectionItem[] = [
  { id: 'top', step: '01', label: 'Acoustic Hub' },
  { id: 'doi-ngu', step: '02', label: 'Đội Ngũ' },
  { id: 'tinh-nang', step: '03', label: 'Hệ Thống' },
  { id: 'linh-vat', step: '04', label: 'Linh Vật 3D' },
  { id: 'thu-vien', step: '05', label: 'Thư Viện' },
  { id: 'tham-gia', step: '06', label: 'Kết Nối' },
]

export const SERVER_CONFIG = {
  name: 'JellyVale',
  versions: 'Java 1.21+ & Bedrock PE',
  tps: '20.0 TPS',
  discordUrl: 'https://discord.gg/5Y69bAThn',
  trailerSrc: '/media/jellyvale-trailer.mp4',
  trailerPoster: '/media/spawn-plaza.jpg',
} as const

export const LANDMARKS_3D: Landmark3D[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh',
    title: 'Đảo Nổi JellyVale',
    coordinates: 'X: 16020 · Y: 87 · Z: 5895',
    summary:
      'Quần đảo hoa anh đào lơ lửng nơi đặt quảng trường trung tâm, đại thụ phát sáng và hạm đội khinh khí cầu.',
    image: '/media/spawn-plaza.jpg',
    cameraPos: [15.5, 10.5, 16.5],
    targetPos: [0, 3.2, 0],
  },
  {
    id: 'world-tree',
    label: 'Đại Thụ',
    title: 'Đại Thụ Hoa Anh Đào',
    coordinates: 'X: 16180 · Y: 66 · Z: 5944',
    summary:
      'Biểu tượng của JellyVale với tán hoa rực sáng trong đêm, dây đèn lồng đỏ và suối cánh hoa rơi không ngừng.',
    image: '/media/world-sakura-tree.jpg',
    cameraPos: [-9.2, 8.8, 10.4],
    targetPos: [-1.4, 5.4, -1.2],
  },
  {
    id: 'sky-airship',
    label: 'Khinh Khí Cầu',
    title: 'Hạm Đội Khinh Khí Cầu',
    coordinates: 'X: 16131 · Y: 125 · Z: 5834',
    summary:
      'Những con tàu hoa anh đào neo đậu giữa tầng mây, điểm hẹn ngắm hoàng hôn và tụ họp của các thành viên.',
    image: '/media/sky-airships.jpg',
    cameraPos: [11.8, 12.6, 8.5],
    targetPos: [4.2, 8.4, -2.5],
  },
  {
    id: 'beacon-plaza',
    label: 'Quảng Trường',
    title: 'Quảng Trường Beacon',
    coordinates: 'X: 911 · Y: 91 · Z: 289',
    summary:
      'Đại lộ đá lát nối liền hàng đèn lồng gỗ anh đào, tháp Beacon chiếu sáng trời đêm và cổng dịch chuyển các vùng đất.',
    image: '/media/fountain-aerial.jpg',
    cameraPos: [9.5, 5.4, 11.2],
    targetPos: [2.2, 2.5, 2.2],
  },
]

export const ADMIN_SHELF_PRERENDER = '/media/prerender/admins-shelf.jpg'

export const ADMIN_MEMBERS: AdminMember[] = [
  {
    id: 'anacon2-explorer',
    step: '01',
    nodeName: 'Admin_01_anacon2_cap',
    handle: '.anacon2',
    editionLabel: 'Decoration Discord',
    role: 'Decoration Discord',
    specialty: 'Trang trí kênh, bố cục & thẩm mỹ Discord',
    styleNote: 'Mũ lưỡi trai caramel & áo khoác bomber nâu',
    bio: 'Phụ trách trang trí và hoàn thiện diện mạo máy chủ Discord JellyVale, giữ mọi kênh thông tin gọn gàng, đẹp mắt và dễ theo dõi cho cộng đồng.',
    accentHex: '#c27a3e',
    portrait: '/media/admins/admin_01.png',
    alt: 'Mô hình 3D Blender của quản trị viên .anacon2 phiên bản mũ lưỡi trai caramel và áo khoác nâu',
    shelfPos: [-3.3, 0.52, -1.35],
  },
  {
    id: 'ngoclann',
    step: '02',
    nodeName: 'Admin_02_NgocLann',
    handle: '.NgocLann',
    editionLabel: 'Chăm Sóc Member',
    role: 'Chăm Sóc Member',
    specialty: 'Hỗ trợ người chơi mới & gắn kết cộng đồng',
    styleNote: 'Áo trùm đầu tai hổ cam vằn nâu',
    bio: 'Luôn đồng hành, lắng nghe và hỗ trợ tận tình từng thành viên trong máy chủ, giúp người chơi mới dễ dàng hòa nhập cùng gia đình JellyVale.',
    accentHex: '#f5821f',
    portrait: '/media/admins/admin_02.png',
    alt: 'Mô hình 3D Blender của quản trị viên .NgocLann mặc bộ đồ liền thân tai hổ màu cam',
    shelfPos: [-1.1, 0.52, -1.35],
  },
  {
    id: 'hhh21',
    step: '03',
    nodeName: 'Admin_03_hhh21',
    handle: 'hhh21',
    editionLabel: 'Dev Web & Admin',
    role: 'Dev Web & Admin',
    specialty: 'Phát triển website & quản trị máy chủ',
    styleNote: 'Tóc xanh ngọc, tai nghe gaming & áo varsity',
    bio: 'Đảm nhiệm xây dựng trải nghiệm web cho JellyVale đồng thời tham gia quản trị vận hành, kết nối hệ thống mượt mà giữa nền tảng web và máy chủ Minecraft.',
    accentHex: '#2eb85c',
    portrait: '/media/admins/admin_03.png',
    alt: 'Mô hình 3D Blender của quản trị viên hhh21 tóc xanh lá đeo tai nghe chụp tai và áo khoác varsity',
    shelfPos: [1.1, 0.52, -1.35],
  },
  {
    id: 'rudoofgames',
    step: '04',
    nodeName: 'Admin_04_RudoOfGames',
    handle: '.RudoOfGames',
    editionLabel: 'Owner & Admin',
    role: 'Owner & Admin',
    specialty: 'Điều hành tổng thể & định hướng JellyVale',
    styleNote: 'Hoodie trắng đen & kính visor phản quang',
    bio: 'Người sáng lập và dẫn dắt máy chủ JellyVale, trực tiếp định hướng phát triển lâu dài, quản trị hệ thống và xây dựng sân chơi sinh tồn bền vững.',
    accentHex: '#9ca3af',
    portrait: '/media/admins/admin_04.png',
    alt: 'Mô hình 3D Blender của quản trị viên .RudoOfGames mặc hoodie trắng đen đeo kính chiến thuật',
    shelfPos: [3.3, 0.52, -1.35],
  },
  {
    id: 'kem',
    step: '05',
    nodeName: 'Admin_05_kem',
    handle: 'Kem',
    editionLabel: 'Chăm Sóc Member',
    role: 'Chăm Sóc Member',
    specialty: 'Chăm sóc cộng đồng & giải đáp thành viên',
    styleNote: 'Mũ kem xoáy dâu vani, quả cherry đỏ & hoodie hồng pastel',
    bio: 'Mang năng lượng thân thiện và chu đáo đến cộng đồng JellyVale, luôn sẵn sàng giải đáp thắc mắc và chăm lo trải nghiệm hằng ngày cho mọi thành viên.',
    accentHex: '#f472b6',
    portrait: '/media/admins/admin_05.png',
    alt: 'Mô hình 3D Blender của quản trị viên Kem đội mũ kem xoáy dâu vani gắn quả cherry đỏ và áo hoodie hồng pastel',
    shelfPos: [-3.3, 0.0, 1.15],
  },
  {
    id: 'trez1724',
    step: '06',
    nodeName: 'Admin_06_Trez1724',
    handle: 'Trez1724',
    editionLabel: 'An Ninh · Pháp Sư · Dev Phụ',
    role: 'An Ninh Server · Pháp Sư · Dev Phụ',
    specialty: 'Bảo mật máy chủ, cân bằng kỹ năng & hỗ trợ kỹ thuật',
    styleNote: 'Tóc vuốt xanh ngọc lam, kính vuông & áo zip',
    bio: 'Vừa giữ vững an ninh máy chủ chống phá hoại, vừa đảm nhận vai trò pháp sư và lập trình viên hỗ trợ tinh chỉnh tính năng, xử lý lỗi nhanh chóng.',
    accentHex: '#14b8a6',
    portrait: '/media/admins/admin_06.png',
    alt: 'Mô hình 3D Blender của quản trị viên Trez1724 tóc xanh ngọc lam đeo kính gọng vuông',
    shelfPos: [-1.1, 0.0, 1.15],
  },
  {
    id: 'mricuti',
    step: '07',
    nodeName: 'Admin_07_mricuti',
    handle: 'mricuti',
    editionLabel: 'Artist',
    role: 'Artist',
    specialty: 'Thiết kế mỹ thuật, hình ảnh & nhận diện sáng tạo',
    styleNote: 'Tóc hai bím tím, kính tím phát sáng & micro xanh',
    bio: 'Nghệ sĩ sáng tạo đứng sau nét thẩm mỹ riêng của JellyVale, thổi hồn vào từng ấn phẩm hình ảnh, tranh vẽ và phong cách cộng đồng.',
    accentHex: '#a855f7',
    portrait: '/media/admins/admin_07.png',
    alt: 'Mô hình 3D Blender của quản trị viên mricuti tóc hai bím tím đeo kính tím phát sáng và tai nghe micro',
    shelfPos: [1.1, 0.0, 1.15],
  },
  {
    id: 'hann0w05763',
    step: '08',
    nodeName: 'Admin_08_Hann0w05763',
    handle: '.Hann0w05763',
    editionLabel: 'Mũ Gấu Xanh OwO',
    role: 'Hỗ Trợ Người Chơi & Nghệ Thuật',
    specialty: 'Trang trí bản đồ & giải đáp tận tâm',
    styleNote: 'Mũ len tai gấu xanh, biểu cảm OwO & túi đeo chéo',
    bio: 'Mang nét dịu dàng vào từng góc xích đu anh đào, luôn lắng nghe góp ý từ thành viên và hỗ trợ nhanh chóng mọi thắc mắc trên Discord.',
    accentHex: '#38bdf8',
    portrait: '/media/admins/admin_08.png',
    alt: 'Mô hình 3D Blender của quản trị viên .Hann0w05763 đội mũ tai gấu xanh dương với gương mặt OwO',
    shelfPos: [3.3, 0.0, 1.15],
  },
]

export const CODEX_TABS: CodexTab[] = [
  {
    id: 'survival',
    label: 'Sinh Tồn & Kinh Tế',
    headline: 'Sinh tồn chuẩn vị, giao thương sống động',
    description:
      'Xây dựng thị trấn mơ ước, phát triển trang trại, trao đổi vật phẩm cùng người chơi khác và tích lũy tài sản trên bảng xếp hạng máy chủ.',
    highlights: [
      { label: 'Kinh tế cân bằng', value: 'Chợ & Giao dịch', note: 'Tự do mua bán tài nguyên giữa các bang hội và người chơi.' },
      { label: 'Bảo vệ đất xây dựng', value: 'Chống phá hoại', note: 'Giữ trọn từng khối công trình tâm huyết cùng bạn bè.' },
      { label: 'Sự kiện theo mùa', value: 'Hàng tuần', note: 'Lễ hội mùa đông, lễ hội hoa anh đào và cuộc thi xây dựng.' },
    ],
  },
  {
    id: 'crossplay',
    label: 'Java & Bedrock',
    headline: 'Một thế giới chung cho PC và điện thoại',
    description:
      'Dù chơi trên máy tính Java Edition hay điện thoại Bedrock PE, bạn đều vào chung bản đồ, chung bang hội và chung sự kiện mà không cần cài mod.',
    highlights: [
      { label: 'Minecraft Java', value: '1.21+', note: 'Hỗ trợ shader mượt mà và các bản cập nhật mới nhất.' },
      { label: 'Minecraft Bedrock / PE', value: 'iOS · Android · Win', note: 'Kết nối trực tiếp từ điện thoại và máy tính bảng không cần cài mod.' },
      { label: 'Không cần mod nặng', value: 'Vào chơi ngay', note: 'Tài nguyên gọn nhẹ, tải nhanh ngay lần đăng nhập đầu tiên.' },
    ],
  },
  {
    id: 'community',
    label: 'Bang Hội & Rank',
    headline: 'Cộng đồng ấm áp, vui là chính',
    description:
      'Lập Team riêng, cùng chăm sóc thú cưng, ngồi xích đu ngắm cực quang và sở hữu huy hiệu danh vọng đẹp mắt mà không phá vỡ cân bằng.',
    highlights: [
      { label: 'Hệ thống Team', value: 'Lập nhóm tự do', note: 'Chia sẻ căn cứ, trò chuyện riêng và cùng chinh phục công trình lớn.' },
      { label: 'Cấp bậc minh bạch', value: 'Member · Donator', note: 'Quyền lợi trang trí, danh hiệu nổi bật và giữ trọn công bằng sinh tồn.' },
      { label: 'Đội ngũ hỗ trợ', value: 'Thân thiện 24/7', note: 'Quản trị viên đồng hành cùng cộng đồng mỗi ngày.' },
    ],
  },
  {
    id: 'performance',
    label: 'Hiệu Năng 20.0 TPS',
    headline: 'Vận hành ổn định cho những công trình lớn',
    description:
      'Hạ tầng máy chủ được tinh chỉnh kỹ lưỡng giúp giữ vững nhịp 20.0 TPS ngay cả khi xây dựng đại thụ khổng lồ hay mở sự kiện đông người.',
    highlights: [
      { label: 'Tốc độ máy chủ', value: '20.0 TPS', note: 'Không giật lag khi di chuyển, bay Elytra hay trồng trọt.' },
      { label: 'Sao lưu tự động', value: 'Định kỳ mỗi ngày', note: 'Dữ liệu thế giới và kho đồ người chơi luôn được bảo vệ.' },
      { label: 'Đường truyền Việt Nam', value: 'Ping thấp ổn định', note: 'Tối ưu độ trễ cho người chơi trong nước và khu vực.' },
    ],
  },
]

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'slime-lightbox',
    title: 'Hộp Đèn Slime King 3D',
    caption:
      'Tiểu cảnh hộp đèn 5 tầng render bằng Blender 5.3 Cycles: linh vật Slime Hoàng Gia xuyên sáng, vương miện thạch anh tím và lâu đài đêm trăng khuyết.',
    location: 'Xưởng Blender 3D',
    image: '/media/jellyvale-slime-banner.jpg',
    alt: 'Hộp đèn 3D cắt giấy nhiều lớp trưng bày Slime King đội vương miện vàng đính thạch anh tím trước lâu đài đêm dưới trăng khuyết',
  },
  {
    id: 'pavilion',
    title: 'Đình Đèn Lồng Anh Đào',
    caption: 'Không gian nghỉ chân rợp cánh hoa rơi dưới ánh đèn lồng vàng ấm áp.',
    location: 'Khu Vườn Trung Tâm',
    image: '/media/sakura-pavilion.jpg',
    alt: 'Đình nghỉ chân bằng gỗ anh đào treo đèn lồng vàng giữa cánh đồng hoa',
  },
  {
    id: 'aurora',
    title: 'Đêm Bắc Cực Quang',
    caption: 'Dải cực quang rực rỡ trên nền trời đêm soi bóng xuống hồ nước làng anh đào.',
    location: 'Quảng Trường Tháp Xoắn',
    image: '/media/aurora-night.jpg',
    alt: 'Cực quang phát sáng trên bầu trời đêm phía sau tháp hoa anh đào và hồ nước',
  },
  {
    id: 'spiral-dawn',
    title: 'Tháp Xoắn Đón Bình Minh',
    caption: 'Ánh nắng đầu ngày xuyên qua tán hoa anh đào và những bậc thang lơ lửng.',
    location: 'Phố Anh Đào',
    image: '/media/spiral-tower-dawn.jpg',
    alt: 'Tháp bậc thang xoắn gỗ anh đào ngập tràn ánh nắng bình minh và cánh hoa rơi',
  },
  {
    id: 'amethyst',
    title: 'Đền Thạch Anh Tím',
    caption: 'Góc check-in lung linh kết hợp cụm tinh thể thạch anh tím và suối nước trong vắt.',
    location: 'Thung Lũng Tinh Thể',
    image: '/media/amethyst-shrine.jpg',
    alt: 'Đền nhỏ trang trí bằng đá thạch anh tím phát sáng và đèn lồng bên cạnh rừng anh đào',
  },
  {
    id: 'winter',
    title: 'Làng Đông Lễ Hội',
    caption: 'Cây thông rực sáng cùng xích đu kẹo gậy trong mùa sự kiện cuối năm của cộng đồng.',
    location: 'Khu Sự Kiện Mùa Đông',
    image: '/media/winter-village.jpg',
    alt: 'Ngôi làng lễ hội mùa đông với cây thông phát sáng và xích đu kẹo gậy đỏ trắng',
  },
  {
    id: 'swing-night',
    title: 'Xích Đu Đêm Cùng Bạn Bè',
    caption: 'Những buổi tối quây quần trò chuyện dưới mái hiên anh đào ấm ánh đèn.',
    location: 'Góc Chill Cộng Đồng',
    image: '/media/cherry-swing-night.jpg',
    alt: 'Nhóm người chơi ngồi cùng nhau trên ghế xích đu gỗ anh đào dưới ánh đèn lồng ban đêm',
  },
  {
    id: 'overlook',
    title: 'Đỉnh Núi Nhìn Xuống Làng',
    caption: 'Tầm nhìn bao trọn ngôi làng hoa anh đào rực rỡ nằm nép mình bên triền đồi xanh.',
    location: 'Đỉnh Đồi Phía Đông',
    image: '/media/village-overlook.jpg',
    alt: 'Góc nhìn từ đỉnh đồi xuống toàn cảnh ngôi làng hoa anh đào dưới bầu trời trong xanh',
  },
  {
    id: 'fountain-aerial',
    title: 'Toàn Cảnh Đài Phun Nước',
    caption: 'Bố cục thành phố từ tầng mây với đài phun nước xanh, lâu đài hồng và khinh khí cầu.',
    location: 'Trung Tâm JellyVale',
    image: '/media/fountain-aerial.jpg',
    alt: 'Ảnh chụp từ trên không của đài phun nước trung tâm, lâu đài hồng và nhiều khinh khí cầu',
  },
]

