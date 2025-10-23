import { Star, CheckCircle } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";

type Review = {
  id: number;
  name: string;   // shown as @name tag on the image
  image: string;  // e.g. /images/reviews/1.jpg
  text: string;   // the review copy
};

export const reviews: Review[] = [
  {
    id: 1,
    name: "priya_sharma",
    image: "/images/reviews/1.jpg",
    text:
      "“I’m really impressed with the album quality. It looks sturdy and well-made — perfect for little hands to flip through.”",
  },
  {
    id: 2,
    name: "ananya_patel",
    image: "/images/reviews/2.jpg",
    text:
      "“I’m so happy with my ClickBook album. It’s a lovely way to save my favorite moments.”",
  },
  {
    id: 3,
    name: "megha_kapoor",
    image: "/images/reviews/3.jpg",
    text:
      "“I ordered a kids’ album from ClickBook, and it’s absolutely adorable! My little one loves looking at the pictures. Great quality and so easy to make.”",
  },
  {
    id: 4,
    name: "rahul_mehta",
    image: "/images/reviews/4.jpg",
    text:
      "“Great quality album! The paper feels premium, and the binding is strong. It’s made to last.”",
  },
  {
    id: 5,
    name: "isha_singh",
    image: "/images/reviews/5.jpg",
    text:
      "“Just made my first ClickBook album — obsessed! 😍 The quality and design are amazing. Can’t wait to make another one from my next trip!”",
  },
  {
    id: 6,
    name: "arjun_verma",
    image: "/images/reviews/6.jpg",
    text:
      "“The photos came out so sharp and vibrant! You can really tell ClickBook uses high-quality printing.”",
  },
  {
    id: 7,
    name: "shreya_menon",
    image: "/images/reviews/7.jpg",
    text:
      "“If you love traveling, then you need ClickBook to cherish every vacation. It’s the perfect way to capture memories and make every trip truly unforgettable.”",
  },

];



export default function ReviewsSection() {
  return (
    <section className="w-full py-16 bg-white">
      <div className="container mx-auto px-4 text-center">
        {/* Header */}
        <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">
          Real ClickBookers Real Reviews
        </h2>

        {/* Stars + Verified */}
        <div className="flex items-center justify-center gap-2 mb-1">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="h-6 w-6 text-[#16A249] fill-[#16A249]" />
          ))}
          <CheckCircle className="h-5 w-5 text-[#16A249]" />
          <span className="text-sm text-gray-500 font-medium">Verified</span>
        </div>

       

        {/* Slider */}
           <Swiper
          slidesPerView={1}
          spaceBetween={20}
          loop={true}                            // ⬅️ loop
          speed={700}                            // ⬅️ slide transition speed (ms)
          autoplay={{
            delay: 2800,                         // ⬅️ time between slides
            disableOnInteraction: false,         // keep autoplay after swipes
            pauseOnMouseEnter: true,             // ⬅️ pause on hover (desktop)
          }}
          pagination={{ clickable: true }}
          breakpoints={{
            640: { slidesPerView: 1.5 },
            768: { slidesPerView: 2.5 },
            1024: { slidesPerView: 3.5 },
            1280: { slidesPerView: 4 },
          }}
          modules={[Pagination, Autoplay]}       // ⬅️ register Autoplay
          className="pb-10 "
        >
          {reviews.map((review) => (
            <SwiperSlide key={review.id}>
              <div className="rounded-xl  mt-8 overflow-hidden shadow-md border border-gray-100 bg-white hover:shadow-lg transition-shadow duration-300">
                {/* Image */}
                <div className="relative">
                  <img
                    src={review.image}
                    alt={review.name}
                    className="w-full h-60 object-cover"
                  />
                  <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                    @{review.name}
                  </div>
                </div>

                {/* Review Text */}
                <div className="p-4 text-center">
                  <p className="text-gray-800 text-sm md:text-base mb-3">
                    {review.text}
                  </p>
                  <div className="flex justify-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4 text-[#16A249] fill-[#16A249]"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
