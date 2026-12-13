import Lenis from 'lenis'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminShowcaseSection } from './components/AdminShowcaseSection'
import { EditionSidebar } from './components/EditionSidebar'
import { Footer } from './components/Footer'
import { GallerySection } from './components/GallerySection'
import { HeroSection } from './components/HeroSection'
import { IntroPreloader } from './components/IntroPreloader'
import { JoinSection } from './components/JoinSection'
import { LightboxDialog, type LightboxPhoto } from './components/LightboxDialog'
import { MascotLightboxSection } from './components/MascotLightboxSection'
import { Navbar } from './components/Navbar'
import { SakuraPetalRain } from './components/SakuraPetalRain'
import { SearchPaletteDialog } from './components/SearchPaletteDialog'
import { VideoCodexSection } from './components/VideoCodexSection'
import { ADMIN_MEMBERS, SIDEBAR_ITEMS, type GalleryItem } from './data/server'

export default function App() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [petalsEnabled, setPetalsEnabled] = useState(true)
  const [activeSectionId, setActiveSectionId] = useState('top')
  const [selectedAdminId, setSelectedAdminId] = useState(ADMIN_MEMBERS[0].id)
  const [lightboxPhotos, setLightboxPhotos] = useState<LightboxPhoto[]>([])
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)

  // Silky Lenis inertial scrolling on desktop fine-pointer only (preserve native 120Hz touch scroll on mobile)
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches
    if (reduceMotion || isTouchDevice) return

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })
    lenisRef.current = lenis

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      rafId = window.requestAnimationFrame(raf)
    }
    rafId = window.requestAnimationFrame(raf)

    return () => {
      window.cancelAnimationFrame(rafId)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  // Keyboard shortcut Cmd/Ctrl+K or '/' opens Search Palette
  useEffect(() => {
    const handleKey = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault()
        setSearchOpen(true)
      } else if (!inInput && ev.key === '/') {
        ev.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  // Track active section for the persistent left Editorial Sidebar
  useEffect(() => {
    const ids = SIDEBAR_ITEMS.map((item) => item.id)
    const nodes = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            setActiveSectionId(entry.target.id)
          }
        }
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: 0.01 }
    )
    nodes.forEach((n) => observer.observe(n))
    return () => observer.disconnect()
  }, [])

  // Progressive fallback for browsers lacking CSS animation-timeline: scroll()
  useEffect(() => {
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timeline', 'scroll()')) {
      return
    }
    const bar = progressRef.current
    if (!bar) return

    let rafId = 0
    const updateProgress = () => {
      rafId = 0
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
      bar.style.transform = `scaleX(${ratio})`
    }
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    updateProgress()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const handleJumpToSection = useCallback((id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    setActiveSectionId(id)
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -72 })
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  const handleOpenSinglePreview = useCallback((image: string, title: string, caption: string) => {
    setLightboxPhotos([{ image, title, caption }])
    setLightboxIndex(0)
  }, [])

  const handleOpenGallery = useCallback((items: GalleryItem[], index: number) => {
    setLightboxPhotos(
      items.map((item) => ({
        image: item.image,
        title: item.title,
        caption: `${item.location} · ${item.caption}`,
      }))
    )
    setLightboxIndex(index)
  }, [])

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null)
  }, [])

  return (
    <div className="min-h-[100dvh] bg-[#050507] text-[#f5f3ef]">
      <IntroPreloader />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-full focus:bg-[#f472b6] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#190913]"
      >
        Chuyển tới nội dung chính
      </a>
      <div ref={progressRef} aria-hidden="true" className="scroll-progress-bar" />
      <SakuraPetalRain enabled={petalsEnabled} />

      <Navbar
        petalsEnabled={petalsEnabled}
        onTogglePetals={() => setPetalsEnabled((prev) => !prev)}
        onOpenSearch={() => setSearchOpen(true)}
        onJump={handleJumpToSection}
      />

      <EditionSidebar
        activeSectionId={activeSectionId}
        onJump={handleJumpToSection}
      />

      <div className="xl:pl-[224px]">
        <main id="main-content">
          <HeroSection />

          <AdminShowcaseSection
            activeAdminId={selectedAdminId}
            onSelectAdmin={setSelectedAdminId}
            onOpenPreview={handleOpenSinglePreview}
          />

          <VideoCodexSection />

          <MascotLightboxSection />

          <GallerySection onSelectItem={handleOpenGallery} />

          <JoinSection />
        </main>

        <Footer />
      </div>

      <LightboxDialog
        photos={lightboxPhotos}
        currentIndex={lightboxIndex}
        onClose={handleCloseLightbox}
        onChangeIndex={setLightboxIndex}
      />

      <SearchPaletteDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onJumpToSection={handleJumpToSection}
        onSelectAdmin={setSelectedAdminId}
        onOpenPreview={handleOpenSinglePreview}
      />
    </div>
  )
}
