import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Tables } from "@/integrations/supabase/types";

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

  const nextSpread = () => {
    if (currentSpread < spreads.length - 1 && !isFlipping) {
      setFlipDirection('forward');
      setIsFlipping(true);
      
      // Animate page turn
      let angle = 0;
      const interval = setInterval(() => {
        angle += 18;
        setPageAngle(angle);
        if (angle >= 180) {
          clearInterval(interval);
          setCurrentSpread(prev => prev + 1);
          setPageAngle(0);
          setIsFlipping(false);
        }
      }, 30);
    }
  };

  const prevSpread = () => {
    if (currentSpread > 0 && !isFlipping) {
      setFlipDirection('backward');
      setIsFlipping(true);
      
      // Animate page turn
      let angle = 0;
      const interval = setInterval(() => {
        angle -= 18;
        setPageAngle(angle);
        if (angle <= -180) {
          clearInterval(interval);
          setCurrentSpread(prev => prev - 1);
          setPageAngle(0);
          setIsFlipping(false);
        }
      }, 30);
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
    const basePageStyle = {
      width: '576px', // 3:2 aspect ratio (1.5x height)
      height: '384px',
      backgroundColor: pageColor,
      border: '2px solid #ddd',
      boxShadow: position === 'left' 
        ? '5px 5px 20px rgba(0,0,0,0.3), inset 5px 0 10px rgba(0,0,0,0.1)' 
        : '-5px 5px 20px rgba(0,0,0,0.3), inset -5px 0 10px rgba(0,0,0,0.1)',
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden',
      position: 'relative' as const,
      borderRadius: '8px',
    };

    if (pageData === 'cover') {
      return (
        <div 
          style={{
            ...basePageStyle,
            background: `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
            padding: '24px',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <h3 
              style={{ 
                color: 'white',
                fontSize: '20px',
                fontWeight: 'bold',
                marginBottom: '8px',
                fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif'
              }}
            >
              {album.title}
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px' }}>{albumDate}</p>
          </div>
          
          {photos[0] && (() => {
            let transformData = null;
            
            // Parse saved transformation data from caption field
            if (photos[0].caption) {
              try {
                const savedData = JSON.parse(photos[0].caption);
                if (savedData.canvasData) {
                  transformData = savedData.canvasData;
                }
              } catch {
                // Not JSON, ignore
              }
            }

            if (transformData) {
              return (
                <div style={{ 
                  flex: 1, 
                  background: 'white', 
                  borderRadius: '8px',
                  overflow: 'hidden',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  position: 'relative'
                }}>
                  <img
                    src={photos[0].image_url}
                    alt="Cover"
                    style={{
                      position: 'absolute',
                      left: `${(transformData.left / 576) * 100}%`,
                      top: `${(transformData.top / 384) * 100}%`,
                      width: `${(transformData.width * transformData.scaleX / 576) * 100}%`,
                      height: `${(transformData.height * transformData.scaleY / 384) * 100}%`,
                      transform: `
                        rotate(${transformData.angle || 0}deg)
                        scaleX(${transformData.flipX ? -1 : 1})
                        scaleY(${transformData.flipY ? -1 : 1})
                      `,
                      transformOrigin: 'center center',
                      objectFit: 'cover'
                    }}
                  />
                </div>
              );
            } else {
              return (
                <div style={{ 
                  flex: 1, 
                  background: 'white', 
                  borderRadius: '8px',
                  overflow: 'hidden',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}>
                  <img
                    src={photos[0].image_url}
                    alt="Cover"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              );
            }
          })()}
          
          {!photos[0] && (
            <div style={{
              flex: 1,
              background: 'rgba(255,255,255,0.2)',
              border: '2px dashed rgba(255,255,255,0.4)',
              borderRadius: '8px',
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
          }}
        >
          <div style={{ marginBottom: '32px' }}>
            <h3 
              style={{ 
                color: 'white',
                fontSize: '24px',
                fontWeight: 'bold',
                marginBottom: '16px',
                fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif'
              }}
            >
              The End
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', marginBottom: '8px' }}>
              Thank you for viewing our memories
            </p>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>{albumDate}</p>
          </div>
          
          <div style={{ marginTop: 'auto' }}>
            <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '10px', marginBottom: '8px' }}>
              Created with
            </div>
            <div 
              style={{ 
                color: 'white',
                fontSize: '16px',
                fontWeight: 'bold',
                fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif'
              }}
            >
              ClickBook
            </div>
          </div>
        </div>
      );
    }

    if (pageData && typeof pageData === 'object') {
      // Parse saved transformation data from caption field
      let transformData = null;
      let actualCaption = '';
      
      if (pageData.caption) {
        try {
          const savedData = JSON.parse(pageData.caption);
          if (savedData.canvasData) {
            transformData = savedData.canvasData;
            actualCaption = savedData.caption || '';
          } else {
            actualCaption = pageData.caption;
          }
        } catch {
          actualCaption = pageData.caption;
        }
      }

      return (
        <div style={basePageStyle}>
          <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
            {transformData ? (
              <img
                src={pageData.image_url}
                alt="Photo"
                                  style={{
                                    position: 'absolute',
                                    left: `${(transformData.left / 576) * 100}%`,
                                    top: `${(transformData.top / 384) * 100}%`,
                                    width: `${(transformData.width * transformData.scaleX / 576) * 100}%`,
                                    height: `${(transformData.height * transformData.scaleY / 384) * 100}%`,
                                    transform: `
                                      rotate(${transformData.angle || 0}deg)
                                      scaleX(${transformData.flipX ? -1 : 1})
                                      scaleY(${transformData.flipY ? -1 : 1})
                                    `,
                                    transformOrigin: 'center center',
                                    objectFit: 'cover'
                                  }}
              />
            ) : (
              <img
                src={pageData.image_url}
                alt="Photo"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
            )}
          </div>
          
          {actualCaption && (
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '12px',
              background: `${pageColor}dd`,
              borderTop: '1px solid #e5e7eb'
            }}>
              <p style={{
                fontSize: '12px',
                textAlign: 'center',
                margin: 0,
                color: pageColor === '#000000' || pageColor === '#8b4513' || pageColor === '#1e3a8a' ? '#ffffff' : '#000000'
              }}>
                {actualCaption}
              </p>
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
      <DialogContent className="max-w-7xl max-h-[95vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Book Preview</DialogTitle>
        </DialogHeader>

        {/* Flipbook container matching your exact styling */}
        <div 
          className="flipbookkk"
          style={{ 
            marginTop: '5vh', 
            marginBottom: '2vh' 
          }}
        >
          {/* Book Title with exact flipbook styling */}
          <h3 
            className="flipbookkk-title"
            style={{
              color: '#ffa200',
              textAlign: 'center',
              fontSize: 'clamp(24px, 5vw, 48px)',
              fontFamily: 'Poppins, sans-serif',
              fontWeight: 900,
              lineHeight: '1.2',
              textShadow: '1px 3px 0px #373737',
              marginBottom: '2rem'
            }}
          >
            {album.title}
          </h3>
          
          {/* Flipbook iframe-like container */}
          <div 
            style={{
              width: '100%', 
              height: '480px',
              border: 'none',
              borderRadius: '8px',
              overflow: 'hidden',
              position: 'relative',
              backgroundColor: '#f8f9fa'
            }}
          >
            {/* Book Container with 3D Perspective and Mouse Interactions */}
            <div 
              ref={bookRef}
              className="w-full h-full flex justify-center items-center"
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
                className="relative transition-transform duration-300 ease-out"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `
                    rotateX(${-10 + (isHovering ? mousePosition.y * 15 : 0)}deg) 
                    rotateY(${isHovering ? mousePosition.x * 10 : 0}deg) 
                    scale(${isHovering ? 1.05 : 1})
                  `,
                  filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.3))',
                  cursor: isHovering ? 'grab' : 'default'
                }}
              >

                {/* Current Spread */}
                <div
                  className="flex transition-transform duration-200"
                  style={{
                    transformStyle: 'preserve-3d',
                    gap: '12px'
                  }}
                >
                  {currentSpreadData.type === 'cover' || currentSpreadData.type === 'back-cover' ? (
                    // Single page (cover or back cover)
                    <div 
                      className="transition-transform duration-300 hover:scale-105"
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
                        className="transition-transform duration-300 hover:scale-105"
                        style={{
                          transform: `rotateY(${5 + (isFlipping && flipDirection === 'backward' ? pageAngle : 0) + (isHovering ? mousePosition.x * 3 : 0)}deg) translateZ(2px)`,
                          transformOrigin: 'right center',
                          transition: isFlipping ? 'none' : 'transform 0.3s ease-out',
                          cursor: 'pointer'
                        }}
                      >
                        {currentSpreadData.left && renderPage(currentSpreadData.left, 'left')}
                      </div>
                      
                      {/* Right Page */}
                      <div 
                        className="transition-transform duration-300 hover:scale-105"
                        style={{
                          transform: `rotateY(${-5 + (isFlipping && flipDirection === 'forward' ? pageAngle : 0) + (isHovering ? mousePosition.x * -3 : 0)}deg) translateZ(2px)`,
                          transformOrigin: 'left center',
                          transition: isFlipping ? 'none' : 'transform 0.3s ease-out',
                          cursor: 'pointer'
                        }}
                      >
                        {currentSpreadData.right && renderPage(currentSpreadData.right, 'right')}
                      </div>
                    </>
                  )}
                </div>

                {/* Page Turning Effect Overlay */}
                {isFlipping && (
                  <div 
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: flipDirection === 'forward' 
                        ? `linear-gradient(${90 + pageAngle/2}deg, transparent 0%, rgba(255,255,255,0.3) ${50 + Math.abs(pageAngle)/4}%, transparent 100%)`
                        : `linear-gradient(${-90 + pageAngle/2}deg, transparent 0%, rgba(255,255,255,0.3) ${50 + Math.abs(pageAngle)/4}%, transparent 100%)`,
                      borderRadius: '8px',
                      opacity: Math.abs(pageAngle) / 180
                    }}
                  />
                )}
              </div>
            </div>
          </div>
          
          {/* Navigation Controls */}
          <div className="flex items-center justify-between mt-6">
            <Button
              variant="outline"
              onClick={prevSpread}
              disabled={currentSpread === 0 || isFlipping}
              className="flex items-center gap-2"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {currentSpread === 0 ? 'Cover' : 
                 currentSpread === spreads.length - 1 ? 'Back Cover' : 
                 `Page ${currentSpread * 2 - 1}-${currentSpread * 2}`} of {spreads.length - 1}
              </span>
              
              {/* Page Dots */}
              <div className="flex gap-1">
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
                    className={`w-2 h-2 rounded-full transition-colors ${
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
              className="flex items-center gap-2"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Book Info */}
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              {photos.length} photos • Landscape format
            </p>
          </div>
        </div>

      </DialogContent>
    </Dialog>
  );
};