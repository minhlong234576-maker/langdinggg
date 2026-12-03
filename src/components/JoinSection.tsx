import {
  CaretDown,
  DiscordLogo,
  GameController,
  Pulse,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { SERVER_CONFIG } from '../data/server'

const JOIN_STEPS = [
  {
    title: 'Tham gia Discord JellyVale',
    detail: 'Nhận thông tin kết nối mới nhất, thông báo sự kiện và kênh hỗ trợ trực tiếp từ cộng đồng.',
  },
  {
    title: 'Vào chơi trên PC hoặc điện thoại',
    detail: 'Hỗ trợ đồng bộ cả Minecraft Java 1.21+ lẫn Bedrock / PE mà không cần cài thêm mod nặng.',
  },
  {
    title: 'Khởi đầu tại Quảng trường',
    detail: 'Lập Team cùng bạn bè, bảo vệ công trình với /claim và xây dựng thị trấn hoa anh đào của riêng bạn.',
  },
]

const FAQ_ITEMS = [
  {
    id: 'mobile',
    q: 'Chơi trên điện thoại Bedrock / PE có cần cài thêm mod hay gói tài nguyên nặng không?',
    a: 'Không cần cài mod. Bạn chỉ cần tham gia Discord JellyVale để nhận thông tin kết nối là có thể chơi chung ngay với người chơi PC.',
  },
  {
    id: 'protect',
    q: 'Công trình tôi xây trong thế giới sinh tồn có được bảo vệ không?',
    a: 'Có. Hệ thống /claim giúp bạn khóa quyền tương tác trên toàn bộ khu đất và rương đồ, đồng thời máy chủ tự động sao lưu định kỳ mỗi ngày.',
  },
  {
    id: 'team',
    q: 'Tôi muốn lập nhóm chơi cùng bạn bè và chia sẻ căn cứ thì làm thế nào?',
    a: 'Ngay khi vào máy chủ, dùng lệnh /team create <tên> để tạo bang hội, mời bạn bè vào Team và đặt điểm dịch chuyển chung cho cả nhóm.',
  },
]

export function JoinSection() {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id)

  return (
    <section
      id="tham-gia"
      className="border-t border-white/[0.1] bg-[#09080d] py-20 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6 lg:px-10">
        <div className="relative border border-white/25 bg-[#0c0b10] p-6 sm:p-10">
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t border-l border-[#f472b6]" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t border-r border-[#f472b6]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b border-l border-[#f472b6]" />
          <span aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r border-b border-[#f472b6]" />

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-[#f5f3ef] sm:text-4xl">
                Bước vào{' '}
                <span className="font-editorial text-[1.16em] font-normal text-[#f472b6]">
                  JellyVale
                </span>{' '}
                hôm nay
              </h2>
              <p className="mt-2.5 max-w-[54ch] text-base text-[#a8a39d]">
                Tham gia máy chủ Discord cộng đồng để nhận thông tin kết nối và bắt đầu chương sinh tồn của riêng bạn.
              </p>
            </div>

            <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[#34d399]/35 bg-[#34d399]/10 px-3.5 py-1.5 font-mono text-xs font-medium text-[#34d399]">
              <Pulse size={14} weight="bold" aria-hidden="true" />
              <span>{SERVER_CONFIG.tps}</span>
            </div>
          </div>

          {/* 3-Step Quickstart */}
          <ol className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {JOIN_STEPS.map((step, i) => (
              <li
                key={step.title}
                className="border border-white/[0.08] bg-[#050507] p-5"
              >
                <span className="font-mono text-xs font-semibold text-[#f472b6]">
                  0{i + 1}
                </span>
                <h3 className="mt-2.5 text-sm font-semibold text-[#f5f3ef]">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#a8a39d]">{step.detail}</p>
              </li>
            ))}
          </ol>

          {/* GPU Grid-Row FAQ Accordion */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="text-xs font-semibold text-[#f5f3ef]">Câu hỏi thường gặp</p>
            <div className="mt-3 divide-y divide-white/[0.08] border border-white/[0.08] bg-[#050507]">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-xs font-medium text-[#f5f3ef] hover:bg-white/[0.03] sm:text-sm"
                    >
                      <span>{item.q}</span>
                      <CaretDown
                        size={15}
                        weight="bold"
                        aria-hidden="true"
                        className={`shrink-0 text-[#f472b6] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                      />
                    </button>
                    <div className="jv-accordion-body" data-open={isOpen ? 'true' : 'false'}>
                      <div className="jv-accordion-inner">
                        <p className="px-4 pb-4 text-xs leading-relaxed text-[#a8a39d]">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <p className="inline-flex items-center gap-2 text-sm text-[#a8a39d]">
              <GameController size={17} weight="duotone" className="text-[#f472b6]" aria-hidden="true" />
              <span>Hỗ trợ phiên bản {SERVER_CONFIG.versions}</span>
            </p>

            <a
              href={SERVER_CONFIG.discordUrl}
              target="_blank"
              rel="noreferrer"
              className="jv-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#f5f3ef] px-6 py-3 text-xs font-semibold text-[#050507] hover:bg-white sm:text-sm"
            >
              <DiscordLogo
                size={17}
                weight="fill"
                className="jv-kinetic-icon text-[#050507]"
                aria-hidden="true"
              />
              <span>Tham gia Discord</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
