
import React, { useEffect, useState } from "react";
import { LinkIcon } from "lucide-react";
import BlogCard from "./BlogCard";
import AnimatedSection from "./AnimatedSection";
import AsciiArt, { ASCII_ART } from "./AsciiArt";
import BlogModal from "./blogs/BlogModal";
import SubscribeSection from "./SubscribeSection";

import { blogPosts, BlogPost } from "@/data/blogs";
import { fetchLatestPosts } from "@/lib/blogApi";

const BlogSection: React.FC = () => {
  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>(blogPosts);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    let active = true;
    fetchLatestPosts(3)
      .then((apiPosts) => {
        if (active && apiPosts.length > 0) {
          setPosts(apiPosts);
        }
      })
      .catch(() => {
        // Keep static fallback posts if API is unavailable
      });
    return () => {
      active = false;
    };
  }, []);
  
  return (
    <section id="blog" className="py-20 relative">
      <div className="container mx-auto px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-4">
            <AsciiArt art={ASCII_ART.BLOG} className="shrink-0" />
            {isDesktop && <SubscribeSection className="w-full md:max-w-lg" />}
          </div>
          
          <AnimatedSection animation="fade-up">
            <h2 className="text-3xl font-bold mb-8 flex items-center">
              <LinkIcon className="mr-2 text-cyber-green" size={24} />
              <span className="cyber-text-gradient">Blog and Writeups</span>
            </h2>
            
            <p className="text-gray-300 mb-10 max-w-3xl">
              Explore my detailed writeups from Hack The Box, TryHackMe, and other platforms. 
              I document vulnerabilities, exploitation techniques, and defensive measures to share knowledge with the security community.
            </p>
            
            <div className="grid md:grid-cols-3 gap-6">
              {posts.map((post) => (
                <div
                  key={post.id || post.title} 
                  className="cursor-pointer transform transition-all hover:scale-[1.02]"
                  onClick={() => setSelectedBlog(post)}
                >
                  <BlogCard {...post} />
                </div>
              ))}
            </div>

            {!isDesktop && (
              <div className="mt-8">
                <SubscribeSection />
              </div>
            )}
            
            <div className="mt-10 text-center">
              <a 
                href="https://blog.samipshah.com.np" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center text-cyber-green hover:underline"
              >
                View all blog posts
                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </a>
            </div>
          </AnimatedSection>
        </div>
      </div>

      {/* Blog Modal */}
      <BlogModal
        blog={selectedBlog}
        onClose={() => setSelectedBlog(null)}
      />
    </section>
  );
};

export default BlogSection;
