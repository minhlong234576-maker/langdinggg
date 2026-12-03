import { Cube } from '@phosphor-icons/react'
import { useState } from 'react'

interface NodeSpec {
  id: string
  label: string
  x: number
  y: number
  stat: string
  detail: string
}

/* Interactive connection-line skill/system constellation inspired by Shopify Winter '26 (REA DOM audit) */
const NODES: NodeSpec[] = [
  {
    id: 'crossplay',
    label: 'Java & PE',
    x: 18,
    y: 22,
    stat: 'PC & Mobile',
    detail: 'Chơi chung bản đồ giữa máy tính Java và điện thoại Bedrock mà không cần cài mod.',
  },
  {
    id: 'tps',
    label: '20.0 TPS',
    x: 82,
    y: 22,
    stat: 'Vận hành mượt',
    detail: 'Tối ưu luồng xử lý chunk và thực thể giúp giữ vững 20.0 TPS kể cả giờ cao điểm.',
  },
  {
    id: 'economy',
    label: 'Kinh tế',
    x: 12,
    y: 54,
    stat: 'Chợ & Giao dịch',
    detail: 'Hệ thống tiền tệ minh bạch, đấu giá vật phẩm và giao thương tự do giữa người chơi.',
  },
  {
    id: 'teams',
    label: 'Bang hội',
    x: 88,
    y: 54,
    stat: 'Lập Team tự do',
    detail: 'Tạo Team riêng, chia sẻ điểm dịch chuyển căn cứ và trò chuyện nhóm tức thời.',
  },
  {
    id: 'protect',
    label: 'Bảo vệ đất',
    x: 24,
    y: 84,
    stat: 'Chống phá hoại',
    detail: 'Khóa rương và khoanh vùng công trình bằng lệnh /claim, sao lưu tự động mỗi ngày.',
  },
  {
    id: 'events',
    label: 'Sự kiện mùa',
    x: 76,
    y: 84,
    stat: 'Hàng tuần',
    detail: 'Lễ hội hoa anh đào, làng tuyết cuối năm và cuộc thi xây dựng nhận danh hiệu độc quyền.',
  },
]

export function EcosystemConstellation() {
  const [activeId, setActiveId] = useState<string>(NODES[0].id)
  const activeNode = NODES.find((n) => n.id === activeId) ?? NODES[0]

  return (
    <div className="mt-6 border border-white/[0.12] bg-[#0c0b10] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-[#f5f3ef]">
          Mạng lưới kết nối hệ sinh thái
        </p>
        <span className="font-mono text-[11px] text-[#f472b6]">{activeNode.stat}</span>
      </div>

      {/* SVG Connection Vectors + Interactive Nodes */}
      <div className="relative mt-4 h-[210px] w-full border border-white/[0.08] bg-[#050507]">
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {NODES.map((node) => {
            const isActive = node.id === activeNode.id
            return (
              <line
                key={node.id}
                x1="50"
                y1="50"
                x2={node.x}
                y2={node.y}
                stroke={isActive ? '#f472b6' : 'rgba(245, 243, 239, 0.16)'}
                strokeWidth={isActive ? '0.65' : '0.35'}
                strokeDasharray={isActive ? undefined : '1.4 1.4'}
              />
            )
          })}
          <circle
            cx="50"
            cy="50"
            r="26"
            fill="none"
            stroke="rgba(245, 243, 239, 0.08)"
            strokeWidth="0.3"
          />
        </svg>

        {/* Central JellyVale Core Hub */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#f472b6]/60 bg-[#0c0b10] text-[#f472b6] shadow-lg shadow-[#f472b6]/20"
        >
          <Cube size={18} weight="duotone" />
        </div>

        {/* Interactive Feature Nodes */}
        {NODES.map((node) => {
          const isActive = node.id === activeNode.id
          return (
            <button
              key={node.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveId(node.id)}
              onMouseEnter={() => setActiveId(node.id)}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              className={`jv-btn absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium ${
                isActive
                  ? 'border border-[#f472b6] bg-[#f472b6] text-[#190913]'
                  : 'border border-white/15 bg-[#0c0b10] text-[#a8a39d] hover:border-white/40 hover:text-[#f5f3ef]'
              }`}
            >
              {node.label}
            </button>
          )
        })}
      </div>

      <p className="mt-3.5 text-xs leading-relaxed text-[#a8a39d]">
        <strong className="font-semibold text-[#f5f3ef]">{activeNode.label}:</strong>{' '}
        {activeNode.detail}
      </p>
    </div>
  )
}

