"use client";

import { useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Image as ImageIcon, Video, Clapperboard, Building2, Sparkles,
  Globe, Users, Play, X, ChevronLeft, ChevronRight
} from "lucide-react";

const categories = [
  { id: "all", label: "All", icon: Sparkles },
  { id: "conferences", label: "Conferences", icon: Building2 },
  { id: "government", label: "Government Events", icon: Globe },
  { id: "exhibitions", label: "Exhibitions", icon: ImageIcon },
  { id: "cultural", label: "Cultural Programs", icon: Clapperboard },
  { id: "corporate", label: "Corporate Events", icon: Users },
];

interface MediaItem {
  id: string;
  type: "image" | "video";
  src: string;
  thumb: string;
  title: string;
  category: string;
  date: string;
  description: string;
}

const mediaItems: MediaItem[] = Array.from({ length: 30 }, (_, i) => {
  const cats = ["conferences", "government", "exhibitions", "cultural", "corporate"];
  const category = cats[i % cats.length];
  const isVideo = i % 7 === 0;
  return {
    id: `media-${i}`,
    type: isVideo ? "video" : "image",
    src: isVideo
      ? "https://www.w3schools.com/html/mov_bbb.mp4"
      : `https://picsum.photos/seed/gallery-${i + 10}/800/600`,
    thumb: `https://picsum.photos/seed/gallery-${i + 10}/400/300`,
    title: `${category.charAt(0).toUpperCase() + category.slice(1)} Event ${i + 1}`,
    category,
    date: `202${Math.floor(i / 6) + 4}-${String((i % 12) + 1).padStart(2, "0")}`,
    description: `A remarkable ${category} event hosted at RIC Jaipur, bringing together distinguished guests and participants.`,
  };
});

export default function GalleryPage() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const filteredItems = activeCategory === "all"
    ? mediaItems
    : mediaItems.filter((item) => item.category === activeCategory);

  const openLightbox = (item: MediaItem) => {
    const index = filteredItems.findIndex((i) => i.id === item.id);
    setLightboxIndex(index);
    setSelectedItem(item);
  };

  const navigateLightbox = (direction: "prev" | "next") => {
    const newIndex = direction === "prev"
      ? (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
      : (lightboxIndex + 1) % filteredItems.length;
    setLightboxIndex(newIndex);
    setSelectedItem(filteredItems[newIndex]);
  };

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative h-[35vh] min-h-[280px] bg-black overflow-hidden">
        <Image
          src="https://picsum.photos/seed/gallery-hero/1800/600"
          alt="RIC Gallery"
          fill
          className="object-cover opacity-60"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="container relative h-full flex flex-col items-center justify-center text-center px-4">
          <Badge variant="secondary" className="mb-4 bg-white/10 backdrop-blur-md border-white/20 text-white">
            <ImageIcon className="h-3 w-3 mr-1.5" />
            Moments Captured
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-white">Gallery</h1>
          <p className="mt-3 text-lg text-white/70 max-w-xl">
            A visual journey through our events, conferences, and memorable moments
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12">
        {/* Category Filter */}
        <div className="flex justify-center mb-10">
          <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full max-w-3xl">
            <TabsList className="w-full h-auto flex-wrap gap-1 bg-transparent p-0">
              {categories.map((cat) => (
                <TabsTrigger
                  key={cat.id}
                  value={cat.id}
                  className="flex items-center gap-1.5 px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full"
                >
                  <cat.icon className="h-3.5 w-3.5" />
                  {cat.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Stats Bar */}
        <div className="flex items-center justify-between mb-8 text-sm text-muted-foreground">
          <p>{filteredItems.length} items</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <ImageIcon className="h-3.5 w-3.5" />
              {filteredItems.filter((i) => i.type === "image").length} Photos
            </span>
            <span className="flex items-center gap-1">
              <Video className="h-3.5 w-3.5" />
              {filteredItems.filter((i) => i.type === "video").length} Videos
            </span>
          </div>
        </div>

        {/* Masonry Grid */}
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="break-inside-avoid cursor-pointer group relative overflow-hidden rounded-xl"
              onClick={() => openLightbox(item)}
            >
              <div className="relative">
                <Image
                  src={item.thumb}
                  alt={item.title}
                  width={400}
                  height={300}
                  className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-110"
                />
                {item.type === "video" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <div className="h-14 w-14 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Play className="h-6 w-6 text-primary fill-primary ml-0.5" />
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all">
                  <p className="text-white font-medium text-sm">{item.title}</p>
                  <p className="text-white/60 text-xs mt-0.5">{item.date}</p>
                </div>
              </div>
              <Badge variant="secondary" className="absolute top-3 left-3 text-xs bg-black/50 text-white border-0 backdrop-blur-sm">
                {item.type === "video" ? "Video" : "Photo"}
              </Badge>
            </div>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-20">
            <ImageIcon className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No items found</h3>
            <p className="text-muted-foreground">Try selecting a different category.</p>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
          onClick={() => setSelectedItem(null)}
        >
          <button
            onClick={() => setSelectedItem(null)}
            className="absolute top-4 right-4 h-10 w-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors z-10"
          >
            <X className="h-5 w-5 text-white" />
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); navigateLightbox("prev"); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors z-10"
          >
            <ChevronLeft className="h-6 w-6 text-white" />
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); navigateLightbox("next"); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors z-10"
          >
            <ChevronRight className="h-6 w-6 text-white" />
          </button>

          <div
            className="max-w-5xl max-h-[85vh] mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedItem.type === "video" ? (
              <video
                src={selectedItem.src}
                controls
                autoPlay
                className="max-h-[85vh] rounded-lg"
              />
            ) : (
              <Image
                src={selectedItem.src}
                alt={selectedItem.title}
                width={1200}
                height={900}
                className="max-h-[85vh] w-auto object-contain rounded-lg"
              />
            )}
            <div className="mt-4 text-center">
              <p className="text-white font-semibold text-lg">{selectedItem.title}</p>
              <p className="text-white/60 mt-1">{selectedItem.description}</p>
              <p className="text-white/40 text-sm mt-1">{selectedItem.date}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
