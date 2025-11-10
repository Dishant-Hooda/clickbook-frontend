import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import { Star, Play } from "lucide-react";
import { motion } from "framer-motion";

const videos = [
  {
    id: 1,
    title: "Spill-Proof Pages",
    src: "https://player.vimeo.com/video/1134154766?badge=0&autopause=0&player_id=0&app_id=58479",
  },
  {
    id: 2,
    title: "Family Safe & Tree-Free",
    src: "https://player.vimeo.com/video/1134154946?badge=0&autopause=0&player_id=0&app_id=58479",
  },
  {
    id: 3,
    title: "Premium Print Quality",
    src: "https://player.vimeo.com/video/1134220606?badge=0&autopause=0&player_id=0&app_id=58479",
  },
];

export default function VideosShowcaseSection() {
  return (
    <section className="w-full py-20 bg-white">
      <div className="container mx-auto px-4 text-center">
        {/* Header */}
        <motion.h2
          className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3 uppercase tracking-tight"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          CLICKBOOK VS OTHERS
        </motion.h2>

        <p className="text-gray-600 mb-12 max-w-2xl mx-auto">
          Beauty lies in the details — ensuring your memories remain safe, vibrant,
          and made to last for generations.
        </p>

        {/* Slider */}
        <Swiper
          modules={[Navigation, Autoplay]}
          navigation={true}
          slidesPerView={1.1}
          spaceBetween={24}
          loop={true}
          autoplay={{ delay: 3000, disableOnInteraction: false }}
          breakpoints={{
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 3 },
          }}
          className="relative pb-12"
        >
          {videos.map((video) => (
            <SwiperSlide key={video.id}>
              <VideoCard video={video} />
            </SwiperSlide>
          ))}
        </Swiper>

 
      </div>
    </section>
  );
}

function VideoCard({ video }: { video: { id: number; title: string; src: string } }) {
  const [isPlaying, setIsPlaying] = useState(false);

  const handlePlay = () => {
    setIsPlaying(true);
  };

  return (
    <div
      className="relative mx-auto w-[80%] sm:w-[90%] md:w-full aspect-[9/16] rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 group"
      onClick={handlePlay}
    >
      <iframe
        src={
          isPlaying
            ? `${video.src}&autoplay=1&muted=0`
            : `${video.src}?autoplay=0&muted=1`
        }
        frameBorder="0"
        allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute top-0 left-0 w-full h-full rounded-2xl"
        title={video.title}
        loading="lazy"
      ></iframe>

      {/* Play Button Overlay */}
      {!isPlaying && (
        <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px] flex items-center justify-center cursor-pointer group">
          <div className="bg-emerald-600/90 text-white rounded-full p-5 shadow-lg hover:scale-110 transition-transform duration-300">
            <Play className="h-8 w-8 fill-white" />
          </div>
        </div>
      )}
    </div>
  );
}
