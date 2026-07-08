import React from 'react';

const PORTFOLIO_IMAGES = [
  { id: 1, url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=1200&auto=format&fit=crop', alt: 'Luxury salon interior' },
  { id: 2, url: 'https://images.unsplash.com/photo-1595152772835-219674b2a8a6?q=80&w=1200&auto=format&fit=crop', alt: 'Precision styling' },
  { id: 3, url: 'https://images.unsplash.com/photo-1521590832167-7bfcfaa6362f?q=80&w=1200&auto=format&fit=crop', alt: 'Premium salon workspace' },
  { id: 4, url: 'https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=1200&auto=format&fit=crop', alt: 'Editorial hair design' },
  { id: 5, url: 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=1200&auto=format&fit=crop', alt: 'Bridal consultation' },
  { id: 6, url: 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?q=80&w=1200&auto=format&fit=crop', alt: 'Hair washing ritual' },
  { id: 7, url: 'https://images.unsplash.com/photo-1600948836101-f9ff51084b39?q=80&w=1200&auto=format&fit=crop', alt: 'Textured cut' },
  { id: 8, url: 'https://images.unsplash.com/photo-1595476108010-b4d1f10d5e43?q=80&w=1200&auto=format&fit=crop', alt: 'Architectural mirror detail' }
];

export default function Portfolio() {
  return (
    <div className="bg-[#FAF9F6] min-h-screen pt-24 font-sans text-[#1A1A1A] selection:bg-[#EAE6E1]">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 pb-32">
        
        {/* Header Section */}
        <div className="max-w-2xl mx-auto text-center mb-24">
          <h2 className="text-[11px] font-black tracking-[0.2em] uppercase text-[#8C857B] mb-4">Our Masterpieces</h2>
          <h1 className="text-5xl md:text-6xl font-serif text-[#1A1A1A] mb-6 leading-tight">Curated Vision.</h1>
          <p className="text-[#8C857B] font-medium leading-relaxed">
            A continuous dialogue between architectural structure and organic flow. 
            Explore our archive of editorial styling, precision cuts, and bespoke color transformations.
          </p>
        </div>

        {/* Masonry / Grid Gallery */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {PORTFOLIO_IMAGES.map((img, index) => (
            <div 
              key={img.id} 
              className={`relative overflow-hidden rounded-md group bg-[#EAE6E1] ${
                index % 3 === 0 ? 'sm:col-span-2 lg:col-span-2 aspect-[16/9]' : 'aspect-square'
              }`}
            >
              {/* Image element with scale hover */}
              <img 
                src={img.url} 
                alt={img.alt} 
                className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05] will-change-transform"
                loading="lazy"
              />
              
              {/* Overlay with subtle fade for premium aesthetic */}
              <div className="absolute inset-0 bg-[#1A1A1A]/0 group-hover:bg-[#1A1A1A]/20 transition-colors duration-500 z-10 pointer-events-none"></div>
              
              {/* Hover Caption */}
              <div className="absolute inset-0 flex items-end p-6 md:p-8 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20 pointer-events-none bg-gradient-to-t from-[#1A1A1A]/80 via-[#1A1A1A]/20 to-transparent">
                <p className="text-[#FAF9F6] font-serif text-xl md:text-2xl tracking-wide font-light">{img.alt}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Heavy Footer CTA */}
        <div className="mt-32 text-center border-t border-[#EAE6E1] pt-24">
            <h3 className="font-serif text-3xl mb-8 text-[#1A1A1A]">Ready for your transformation?</h3>
            <a href="/" className="inline-block border border-[#2C2C2B] bg-[#2C2C2B] text-[#FAF9F6] px-12 py-5 text-xs tracking-[0.2em] uppercase font-bold hover:bg-transparent hover:text-[#2C2C2B] transition-all duration-500 shadow-md hover:shadow-none">
                Book a Consultation
            </a>
        </div>
      </div>
    </div>
  );
}
