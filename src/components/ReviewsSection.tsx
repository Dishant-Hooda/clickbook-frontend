import { Star, CheckCircle } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";

type Review = {
  id: number;
  name: string;
  location?: string;
  image: string;
  text: string;
};

const reviews: Review[] = [
  {
    id: 1,
    name: "Priya Sharma",
    location: "Mumbai",
    image: "/images/reviews/1.jpg",
    text:
      "The album quality exceeded my expectations. The pages feel premium and the colors came out beautifully.",
  },
  {
    id: 2,
    name: "Ananya Patel",
    location: "Bangalore",
    image: "/images/reviews/2.jpg",
    text:
      "ClickBook made it incredibly easy to turn my photos into a physical album I’ll keep forever.",
  },
  {
    id: 3,
    name: "Megha Kapoor",
    location: "Delhi",
    image: "/images/reviews/3.jpg",
    text:
      "I ordered a kids album and my daughter absolutely loves it. Strong pages, safe corners, and vibrant prints.",
  },
  {
    id: 4,
    name: "Rahul Mehta",
    location: "Pune",
    image: "/images/reviews/4.jpg",
    text:
      "You can feel the quality the moment you open the album. This is not a cheap print product.",
  },
  {
    id: 5,
    name: "Isha Singh",
    location: "Jaipur",
    image: "/images/reviews/5.jpg",
    text:
      "I was surprised by how professional the album looks. Definitely ordering more for future trips.",
  },
];

export default function ReviewsSection() {
  return (
    <section className="w-full py-20 bg-white">
      <div className="container mx-auto px-4 text-center">

        {/* Header */}
        <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">
          Albums Our Customers Love
        </h2>

        <p className="text-gray-600 text-sm md:text-base mb-6">
          Real albums. Real families. Printed with premium quality.
        </p>

        {/* Stars */}
        <div className="flex items-center justify-center gap-2 mb-12">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="h-5 w-5 text-[#16A249] fill-[#16A249]" />
          ))}
          <CheckCircle className="h-5 w-5 text-[#16A249]" />
          <span className="text-sm text-gray-500 font-medium">
            Verified Customers
          </span>
        </div>

        {/* Slider */}
        <Swiper
          slidesPerView={1}
          spaceBetween={32}
          loop
          speed={650}
          autoplay={{
            delay: 4200,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          pagination={{ clickable: true }}
          breakpoints={{
            640: { slidesPerView: 1.2 },
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 2.8 },
            1280: { slidesPerView: 3.2 },
          }}
          modules={[Pagination, Autoplay]}
          className="pb-12"
        >
          {reviews.map((review) => (
            <SwiperSlide key={review.id}>
              <div className="rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-shadow duration-300">

                {/* BIG IMAGE */}
                <div className="relative h-[420px]">
                  <img
                    src={review.image}
                    alt={review.name}
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover"
                  />

                  {/* Overlay badge */}
                  <div className="absolute bottom-3 left-3 bg-black/65 backdrop-blur text-white text-xs px-3 py-1 rounded-full">
                    Verified Album
                  </div>
                </div>

                {/* CONTENT */}
                <div className="p-5 text-left">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {review.name}
                      </p>
                      {review.location && (
                        <p className="text-xs text-gray-500">
                          {review.location}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 text-[#16A249] fill-[#16A249]"
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-gray-700 text-sm leading-relaxed">
                    “{review.text}”
                  </p>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
