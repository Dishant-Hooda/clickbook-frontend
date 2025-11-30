import { useState, useEffect, useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import { Play } from "lucide-react";
import { motion } from "framer-motion";

type VideoItem = {
  id: number;
  title: string;
  src: string;
};

const videos: VideoItem[] = [
  {
    id: 1,
    title: "Spill-Proof Pages",
    src: "https://player.vimeo.com/video/1134154766?badge=0&autopause=0",
  },
  {
    id: 2,
    title: "Family-Safe & Tree-Free",
    src: "https://player.vimeo.com/video/1134154946?badge=0&autopause=0",
  },
  {
    id: 3,
    title: "Premium Print Quality",
    src: "https://player.vimeo.com/video/1134220606?badge=0&autopause=0",
  },
];

export default function VideosShowcaseSection() {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Step 1: One click unlocks sound for all videos
  useEffect(() => {
    const enable = () => setSoundEnabled(true);
    window.addEventListener("click", enable, { once: true });
    return () => window.removeEventListener("click", enable);
  }, []);

  return (
    <section className="w-full py-24 bg-white">
      <div className="max-w-6xl mx-auto px-4">

        {/* Header */}
        <motion.h2
          className="text-4xl md:text-5xl font-semibold text-gray-900 mb-4 tracking-tight"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
        >
          Why Clickbook
        </motion.h2>

        <p className="text-gray-600 text-lg max-w-2xl leading-relaxed mb-14">
          Designed with care. Built to last.
          Your memories deserve a home that’s beautiful, durable,
          and safe for generations.
        </p>

        {/* Swiper */}
        <Swiper
          modules={[Navigation, Autoplay]}
          navigation
          slidesPerView={1.2}
          spaceBetween={32}
          loop
          autoplay={{ delay: 3500, disableOnInteraction: false }}
          breakpoints={{
            768: { slidesPerView: 2.2 },
            1024: { slidesPerView: 3 },
          }}
          onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
          className="pb-10 !px-0"
        >
          {videos.map((video, index) => (
            <SwiperSlide key={video.id} className="!p-0">
              <VideoCard
                video={video}
                isActive={activeIndex === index}
                soundEnabled={soundEnabled}
              />
            </SwiperSlide>
          ))}
        </Swiper>

      </div>
    </section>
  );
}

/* ---------------------------- */
/* VIDEO CARD + AUTO-PAUSE LOGIC */
/* ---------------------------- */

function VideoCard({
  video,
  isActive,
  soundEnabled,
}: {
  video: VideoItem;
  isActive: boolean;
  soundEnabled: boolean;
}) {
  const [showOverlay, setShowOverlay] = useState(true);
  const [inView, setInView] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Step 2: Detect when video enters/leaves viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0].isIntersecting),
      { threshold: 0.5 } // must be at least 50% visible
    );

    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  // Step 3: Only play when active + in viewport
  const shouldPlay = isActive && inView ? 1 : 0;
  const muted = soundEnabled ? 0 : 1;

  return (
    <motion.div
      ref={cardRef}
      className="bg-white rounded-xl shadow-sm hover:shadow-xl transition duration-300 overflow-hidden"
      whileHover={{ y: -3 }}
    >
      <div className="relative w-full aspect-[9/16] overflow-hidden bg-black/5">

        {/* AUTO-PLAY IFRAME */}
        <iframe
          src={`${video.src}&autoplay=${shouldPlay}&muted=${muted}`}
          className="absolute inset-0 w-full h-full object-cover"
          allow="autoplay; fullscreen; picture-in-picture"
          frameBorder="0"
          title={video.title}
        />

        {/* TikTok style bubble */}
        {!soundEnabled && (
          <div className="absolute top-3 right-3 bg-black/70 text-white text-xs 
                          px-3 py-1.5 rounded-full shadow-md animate-pulse pointer-events-none">
            Tap to enable sound 🔊
          </div>
        )}

        {/* Start Play Overlay (removes on click) */}
        {showOverlay && isActive && inView && (
          <div
            className="absolute inset-0 bg-black/20 flex items-center justify-center cursor-pointer"
            onClick={() => setShowOverlay(false)}
          >
            <div className="bg-white/95 rounded-full p-4 shadow-lg">
              <Play className="h-7 w-7 text-emerald-600" />
            </div>
          </div>
        )}
      </div>

      {/* Title */}
      <div className="px-4 py-3">
        <h3 className="text-lg font-medium text-gray-900">
          {video.title}
        </h3>
      </div>
    </motion.div>
  );
}
