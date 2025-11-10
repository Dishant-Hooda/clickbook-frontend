import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Tables } from "@/integrations/supabase/types";
import { renderPageToImage, parseCaptionData } from "@/lib/pageRenderer";

type Album = Tables<"photo_albums">;
type AlbumPhoto = Tables<"album_photos">;

interface BookPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  album: Album;
  photos: AlbumPhoto[];
}

const colorOptions = [
  { value: "shield", label: "Shield", color: "#1E40AF" },
  { value: "armor", label: "Armor", color: "#DC2626" },
  { value: "moonlit", label: "Moonlit", color: "#9333EA" },
  { value: "ocean", label: "Ocean", color: "#0EA5E9" },
  { value: "cashmere", label: "Cashmere", color: "#F3F4F6" },
  { value: "lilac", label: "Lilac", color: "#C084FC" },
  { value: "snow", label: "Snow", color: "#FFFFFF" },
  { value: "sage", label: "Sage", color: "#84CC16" },
  { value: "daydream", label: "Daydream", color: "#60A5FA" },
  { value: "soft", label: "Soft", color: "#F472B6" },
  { value: "desert", label: "Desert", color: "#A3A3A3" },
  { value: "mint", label: "Mint", color: "#10B981" },
];

const fontOptions = [
  { value: "playfair", label: "Playfair Display", family: "Playfair Display, serif" },
  { value: "montserrat", label: "Montserrat", family: "Montserrat, sans-serif" },
  { value: "dancing", label: "Dancing Script", family: "Dancing Script, cursive" },
  { value: "lora", label: "Lora", family: "Lora, serif" },
  { value: "pacifico", label: "Pacifico", family: "Pacifico, cursive" },
  { value: "roboto", label: "Roboto", family: "Roboto, sans-serif" },
  { value: "crimson", label: "Crimson Text", family: "Crimson Text, serif" },
  { value: "vibes", label: "Great Vibes", family: "Great Vibes, cursive" },
];

export const BookPreview = ({ isOpen, onClose, album, photos }: BookPreviewProps) => {
  const [currentSpread, setCurrentSpread] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'forward' | 'backward'>('forward');
  const [pageAngle, setPageAngle] = useState(0);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const bookRef = useRef<HTMLDivElement>(null);
  const [renderedPages, setRenderedPages] = useState<Record<number, string>>({});
  
  // Audio refs for page turning sounds
  const pageFlipAudioRef = useRef<HTMLAudioElement | null>(null);
  const pageRustleAudioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio
  useEffect(() => {
    // Create audio elements for page sounds
    pageFlipAudioRef.current = new Audio('/sounds/page-turn.mp3');
    pageRustleAudioRef.current = new Audio('/sounds/page-rustle.mp3');
    
    // Set volume levels
    if (pageFlipAudioRef.current) pageFlipAudioRef.current.volume = 0.4;
    if (pageRustleAudioRef.current) pageRustleAudioRef.current.volume = 0.3;
    
    return () => {
      // Cleanup
      if (pageFlipAudioRef.current) {
        pageFlipAudioRef.current.pause();
        pageFlipAudioRef.current = null;
      }
      if (pageRustleAudioRef.current) {
        pageRustleAudioRef.current.pause();
        pageRustleAudioRef.current = null;
      }
    };
  }, []);

  // Play sound effect
  const playPageSound = (type: 'flip' | 'rustle') => {
    try {
      const audio = type === 'flip' ? pageFlipAudioRef.current : pageRustleAudioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(err => {
          // Ignore autoplay restrictions
          console.log('Audio playback prevented:', err);
        });
      }
    } catch (error) {
      // Silently fail if audio not available
    }
  };
  
  // Parse album description for styling options
  const albumConfig = album.description ? JSON.parse(album.description) : {};
  const selectedFont = albumConfig.font || 'modern';
  const selectedColor = albumConfig.color || 'shield';
  const albumDate = albumConfig.date || new Date().toISOString().split('T')[0];
  const pageColor = albumConfig.pageColor || '#ffffff';

  const currentColorData = colorOptions.find(c => c.value === selectedColor);
  const currentColor = currentColorData?.color || '#1E40AF';

  // Create spreads: cover + pairs of photos + back cover
  const createSpreads = () => {
    const spreads = [];
    
    // Cover spread (single page) - uses first photo
    spreads.push({ type: 'cover', left: null, right: 'cover' });
    
    if (photos.length > 1) {
      // Start from second photo (index 1) since first photo is on cover
      for (let i = 1; i < photos.length; i += 2) {
        const leftPhoto = photos[i];
        const rightPhoto = photos[i + 1] || null;
        spreads.push({ 
          type: 'content', 
          left: leftPhoto, 
          right: rightPhoto 
        });
      }
    } else if (photos.length === 1) {
      // Only one photo total (used on cover), so add blank pages
      spreads.push({ type: 'content', left: 'blank', right: 'blank' });
    } else {
      // No photos at all, just blank pages
      spreads.push({ type: 'content', left: 'blank', right: 'blank' });
    }
    
    // Add back cover as single page
    spreads.push({ type: 'back-cover', left: null, right: 'back-cover' });
    
    return spreads;
  };

  const spreads = createSpreads();

  // Render all pages when photos change
  useEffect(() => {
    const renderAllPages = async () => {
      const pages: Record<number, string> = {};
      
      // Render each photo page
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        const { transformData, actualCaption, isCollage } = parseCaptionData(photo.caption);
        
        // Use 600x600 for cover (first photo), 400x400 for others
        const isCover = i === 0;
        
        // For collages, pass the full caption JSON; for regular photos, pass just the text caption
        const imgUrl = await renderPageToImage({
          imageUrl: photo.image_url,
          transformData,
          caption: isCollage ? photo.caption : actualCaption,
          pageColor: pageColor,
          canvasWidth: isCover ? 600 : 400,
          canvasHeight: isCover ? 600 : 400,
        });
        pages[i] = imgUrl;
      }
      
      setRenderedPages(pages);
    };
    
    if (photos.length > 0 && isOpen) {
      renderAllPages();
    }
  }, [photos, pageColor, isOpen]);

  const nextSpread = () => {
    if (currentSpread < spreads.length - 1 && !isFlipping) {
      setFlipDirection('forward');
      setIsFlipping(true);
      
      // Play page flip sound
      playPageSound('flip');
      
      // Smooth page turn animation with realistic curve
      let progress = 0;
      const duration = 800; // ms
      const startTime = Date.now();
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        progress = Math.min(elapsed / duration, 1);
        
        // Play rustle sound at midpoint
        if (progress >= 0.5 && progress < 0.52) {
          playPageSound('rustle');
        }
        
        // Cubic easing for smooth acceleration and deceleration
        const eased = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        
        const angle = eased * 180;
        setPageAngle(angle);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setCurrentSpread(prev => prev + 1);
          setPageAngle(0);
          setIsFlipping(false);
        }
      };
      
      requestAnimationFrame(animate);
    }
  };

  const prevSpread = () => {
    if (currentSpread > 0 && !isFlipping) {
      setFlipDirection('backward');
      setIsFlipping(true);
      
      // Play page flip sound
      playPageSound('flip');
      
      // Smooth page turn animation with realistic curve
      let progress = 0;
      const duration = 800; // ms
      const startTime = Date.now();
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        progress = Math.min(elapsed / duration, 1);
        
        // Play rustle sound at midpoint
        if (progress >= 0.5 && progress < 0.52) {
          playPageSound('rustle');
        }
        
        // Cubic easing for smooth acceleration and deceleration
        const eased = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        
        const angle = -eased * 180;
        setPageAngle(angle);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setCurrentSpread(prev => prev - 1);
          setPageAngle(0);
          setIsFlipping(false);
        }
      };
      
      requestAnimationFrame(animate);
    }
  };

  // Mouse interaction handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!bookRef.current) return;
    
    const rect = bookRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const mouseX = (e.clientX - centerX) / (rect.width / 2);
    const mouseY = (e.clientY - centerY) / (rect.height / 2);
    
    setMousePosition({ x: mouseX, y: mouseY });
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setMousePosition({ x: 0, y: 0 });
  };

  const renderPage = (pageData: any, position: 'left' | 'right') => {
    // 8x8 inch square pages
    const basePageStyle = {
      width: '100%',
      aspectRatio: '1',
      maxWidth: '400px',
      maxHeight: '400px',
      backgroundColor: pageColor,
      border: '2px solid #ddd',
      boxShadow: position === 'left' 
        ? '5px 5px 20px rgba(0,0,0,0.3), inset 5px 0 10px rgba(0,0,0,0.1)' 
        : '-5px 5px 20px rgba(0,0,0,0.3), inset -5px 0 10px rgba(0,0,0,0.1)',
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden',
      position: 'relative' as const,
    };

    if (pageData === 'cover') {
      return (
        <div 
          style={{
            ...basePageStyle,
            background: `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '12px', flexShrink: 0 }}>
            <h3 
              style={{ 
                color: 'white',
                fontSize: '18px',
                fontWeight: 'bold',
                marginBottom: '4px',
                fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif'
              }}
            >
              {album.title}
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px' }}>{albumDate}</p>
          </div>
          
          {photos[0] && (() => {
            const photoIndex = 0;
            
            return (
              <div style={{ 
                flex: 1, 
                overflow: 'hidden',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {renderedPages[photoIndex] ? (
                  <img
                    src={renderedPages[photoIndex]}
                    alt="Cover"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain'
                    }}
                  />
                ) : (
                  <div style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#999'
                  }}>
                    Loading...
                  </div>
                )}
              </div>
            );
          })()}
          
          {!photos[0] && (
            <div style={{
              flex: 1,
              background: 'rgba(255,255,255,0.2)',
              border: '2px dashed rgba(255,255,255,0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>No cover image</span>
            </div>
          )}
        </div>
      );
    }

    if (pageData === 'blank') {
      return (
        <div style={basePageStyle}>
          {/* Blank page */}
        </div>
      );
    }

    if (pageData === 'back-cover') {
      return (
        <div 
          style={{
            ...basePageStyle,
            background: `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
            padding: '24px',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center' as const,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <h3 
              style={{ 
                color: 'white',
                fontSize: '48px',
                fontWeight: 'bold',
                marginBottom: '16px',
                fontFamily: 'cursive'
              }}
            >
              ClickBook
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '18px' }}>
              Creating memories that last forever
            </p>
          </div>
        </div>
      );
    }

    if (pageData && typeof pageData === 'object') {
      // Use pre-rendered page image
      const photoIndex = photos.findIndex(p => p.id === pageData.id);
      
      return (
        <div style={basePageStyle}>
          {renderedPages[photoIndex] ? (
            <img
              src={renderedPages[photoIndex]}
              alt="Photo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain'
              }}
            />
          ) : (
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#999'
            }}>
              Loading...
            </div>
          )}
        </div>
      );
    }

    return <div style={basePageStyle}></div>;
  };

  const currentSpreadData = spreads[currentSpread];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[95vh] overflow-y-auto rounded-none">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">Book Preview</DialogTitle>
        </DialogHeader>

        <div className="w-full py-4 px-2 sm:px-6">
          {/* Book Container with 3D Perspective and Mouse Interactions */}
          <div 
            ref={bookRef}
            className="w-full flex justify-center items-center py-8"
            style={{
              perspective: '2000px',
              perspectiveOrigin: 'center center'
            }}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {/* Book Spread with Realistic Page Flip and Hover Effects */}
            <div 
              className="relative transition-transform duration-300 ease-out w-full max-w-[850px]"
              style={{
                transformStyle: 'preserve-3d',
                transform: `
                  rotateX(${-10 + (isHovering ? mousePosition.y * 15 : 0)}deg) 
                  rotateY(${isHovering ? mousePosition.x * 10 : 0}deg) 
                  scale(${isHovering ? 1.02 : 1})
                `,
                filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.3))',
                cursor: isHovering ? 'grab' : 'default'
              }}
            >

              {/* Current Spread */}
              <div
                className="flex justify-center items-center transition-transform duration-200"
                style={{
                  transformStyle: 'preserve-3d',
                  gap: 'clamp(8px, 2vw, 16px)'
                }}
              >
                {currentSpreadData.type === 'cover' || currentSpreadData.type === 'back-cover' ? (
                  // Single page (cover or back cover)
                  <div 
                    className="transition-transform duration-300 hover:scale-105 w-full max-w-[400px]"
                    style={{
                      transform: currentSpreadData.type === 'cover' 
                        ? `rotateY(${-5 + (isHovering ? mousePosition.x * 5 : 0)}deg) translateZ(4px)` 
                        : `rotateY(${5 + (isHovering ? mousePosition.x * 5 : 0)}deg) translateZ(4px)`,
                      transformOrigin: currentSpreadData.type === 'cover' ? 'right center' : 'left center',
                      transition: 'transform 0.3s ease-out',
                      cursor: 'pointer'
                    }}
                  >
                    {renderPage(currentSpreadData.right || currentSpreadData.type, 'right')}
                  </div>
                ) : (
                  // Two-page spread
                  <>
                    {/* Left Page */}
                    <div 
                      className="relative w-full max-w-[400px]"
                      style={{
                        transform: `
                          rotateY(${5 + (isFlipping && flipDirection === 'backward' ? pageAngle : 0) + (isHovering ? mousePosition.x * 3 : 0)}deg) 
                          translateZ(${isFlipping && flipDirection === 'backward' ? Math.abs(pageAngle) / 90 * 20 : 2}px)
                          scale(${isFlipping && flipDirection === 'backward' ? 1 + Math.abs(pageAngle) / 900 : 1})
                        `,
                        transformOrigin: 'right center',
                        transition: isFlipping ? 'none' : 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        cursor: 'pointer',
                        filter: isFlipping && flipDirection === 'backward' 
                          ? `brightness(${1 - Math.abs(pageAngle) / 360})`
                          : 'none'
                      }}
                    >
                      {currentSpreadData.left && renderPage(currentSpreadData.left, 'left')}
                      
                      {/* Paper curl shadow on left page when flipping backward */}
                      {isFlipping && flipDirection === 'backward' && (
                        <div 
                          className="absolute inset-0 pointer-events-none rounded-lg"
                          style={{
                            background: `linear-gradient(to left, 
                              rgba(0,0,0,${Math.abs(pageAngle) / 180 * 0.3}) 0%, 
                              transparent ${Math.abs(pageAngle) / 2}%)`,
                            opacity: Math.abs(pageAngle) / 180
                          }}
                        />
                      )}
                    </div>
                    
                    {/* Right Page */}
                    <div 
                      className="relative w-full max-w-[400px]"
                      style={{
                        transform: `
                          rotateY(${-5 + (isFlipping && flipDirection === 'forward' ? pageAngle : 0) + (isHovering ? mousePosition.x * -3 : 0)}deg) 
                          translateZ(${isFlipping && flipDirection === 'forward' ? Math.abs(pageAngle) / 90 * 20 : 2}px)
                          scale(${isFlipping && flipDirection === 'forward' ? 1 + Math.abs(pageAngle) / 900 : 1})
                        `,
                        transformOrigin: 'left center',
                        transition: isFlipping ? 'none' : 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        cursor: 'pointer',
                        filter: isFlipping && flipDirection === 'forward' 
                          ? `brightness(${1 - Math.abs(pageAngle) / 360})`
                          : 'none'
                      }}
                    >
                      {currentSpreadData.right && renderPage(currentSpreadData.right, 'right')}
                      
                      {/* Paper curl shadow on right page when flipping forward */}
                      {isFlipping && flipDirection === 'forward' && (
                        <div 
                          className="absolute inset-0 pointer-events-none rounded-lg"
                          style={{
                            background: `linear-gradient(to right, 
                              rgba(0,0,0,${Math.abs(pageAngle) / 180 * 0.3}) 0%, 
                              transparent ${Math.abs(pageAngle) / 2}%)`,
                            opacity: Math.abs(pageAngle) / 180
                          }}
                        />
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Page Turning Effect Overlay - Enhanced with curl shadow */}
              {isFlipping && (
                <div 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: flipDirection === 'forward' 
                      ? `radial-gradient(ellipse at ${100 - Math.abs(pageAngle) / 2}% center, 
                          rgba(0,0,0,${Math.abs(pageAngle) / 180 * 0.4}) 0%, 
                          rgba(255,255,255,${Math.abs(pageAngle) / 180 * 0.2}) ${30 + Math.abs(pageAngle) / 6}%, 
                          transparent ${50 + Math.abs(pageAngle) / 4}%)`
                      : `radial-gradient(ellipse at ${Math.abs(pageAngle) / 2}% center, 
                          rgba(0,0,0,${Math.abs(pageAngle) / 180 * 0.4}) 0%, 
                          rgba(255,255,255,${Math.abs(pageAngle) / 180 * 0.2}) ${30 + Math.abs(pageAngle) / 6}%, 
                          transparent ${50 + Math.abs(pageAngle) / 4}%)`,
                    borderRadius: '8px',
                    opacity: Math.abs(pageAngle) / 180,
                    mixBlendMode: 'multiply'
                  }}
                />
              )}
            </div>
          </div>
          
          {/* Navigation Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8">
            <Button
              variant="outline"
              onClick={prevSpread}
              disabled={currentSpread === 0 || isFlipping}
              className="flex items-center gap-2 w-full sm:w-auto"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <span className="text-sm text-muted-foreground">
                {currentSpread === 0 ? 'Cover' : 
                 currentSpread === spreads.length - 1 ? 'Back Cover' : 
                 `Page ${currentSpread * 2 - 1}-${currentSpread * 2}`} of {spreads.length - 1}
              </span>
              
              {/* Page Dots */}
              <div className="flex gap-1.5">
                {spreads.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (!isFlipping && index !== currentSpread) {
                        setFlipDirection(index > currentSpread ? 'forward' : 'backward');
                        setIsFlipping(true);
                        setTimeout(() => {
                          setCurrentSpread(index);
                          setIsFlipping(false);
                        }, 600);
                      }
                    }}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      index === currentSpread ? 'bg-primary' : 'bg-gray-300'
                    }`}
                  />
                ))}
              </div>
            </div>

            <Button
              variant="outline"
              onClick={nextSpread}
              disabled={currentSpread === spreads.length - 1 || isFlipping}
              className="flex items-center gap-2 w-full sm:w-auto"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Book Info */}
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              {photos.length} photos • 8x8 inch square format
            </p>
          </div>
        </div>

      </DialogContent>
    </Dialog>
  );
};