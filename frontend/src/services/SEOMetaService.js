/**
 * SEO Meta Tags - Search Engine Optimization
 * Dinamik meta tag yönetimi
 */

class SEOMetaService {
    constructor() {
        this.defaultMeta = {
            title: 'FlowMate - AI Destekli Kişisel Planlayıcı',
            description: 'FlowMate, yapay zeka destekli kişisel günlük planlayıcı. Ruh halinize ve enerjinize göre özel planlar oluşturun.',
            keywords: 'AI planlayıcı, kişisel plan, yapay zeka, mood tracking, wellness, productivity',
            author: 'FlowMate Team',
            robots: 'index, follow',
            ogImage: '/og-image.png',
            twitterCard: 'summary_large_image',
            themeColor: '#667eea',
            canonical: window.location.href
        };
        
        this.init();
    }

    init() {
        this.updateMetaTags();
        this.setupCanonical();
        this.setupStructuredData();
    }

    updateMetaTags(meta = {}) {
        const mergedMeta = { ...this.defaultMeta, ...meta };
        
        // Title
        this.updateTitle(mergedMeta.title);
        
        // Description
        this.updateMetaTag('description', mergedMeta.description);
        
        // Keywords
        this.updateMetaTag('keywords', mergedMeta.keywords);
        
        // Author
        this.updateMetaTag('author', mergedMeta.author);
        
        // Robots
        this.updateMetaTag('robots', mergedMeta.robots);
        
        // Open Graph
        this.updateMetaProperty('og:title', mergedMeta.title);
        this.updateMetaProperty('og:description', mergedMeta.description);
        this.updateMetaProperty('og:image', mergedMeta.ogImage);
        this.updateMetaProperty('og:type', 'website');
        this.updateMetaProperty('og:url', mergedMeta.canonical);
        
        // Twitter Card
        this.updateMetaProperty('twitter:card', mergedMeta.twitterCard);
        this.updateMetaProperty('twitter:title', mergedMeta.title);
        this.updateMetaProperty('twitter:description', mergedMeta.description);
        this.updateMetaProperty('twitter:image', mergedMeta.ogImage);
        
        // Theme color
        this.updateMetaTag('theme-color', mergedMeta.themeColor);
        
        // Viewport
        this.updateMetaTag('viewport', 'width=device-width, initial-scale=1.0');
        
        // Charset
        this.updateMetaTag('charset', 'UTF-8');
    }

    updateTitle(title) {
        document.title = title;
        this.updateMetaProperty('og:title', title);
        this.updateMetaProperty('twitter:title', title);
    }

    updateMetaTag(name, content) {
        let tag = document.querySelector(`meta[name="${name}"]`);
        if (!tag) {
            tag = document.createElement('meta');
            tag.name = name;
            document.head.appendChild(tag);
        }
        tag.content = content;
    }

    updateMetaProperty(property, content) {
        let tag = document.querySelector(`meta[property="${property}"]`);
        if (!tag) {
            tag = document.createElement('meta');
            tag.property = property;
            document.head.appendChild(tag);
        }
        tag.content = content;
    }

    setupCanonical() {
        let link = document.querySelector('link[rel="canonical"]');
        if (!link) {
            link = document.createElement('link');
            link.rel = 'canonical';
            document.head.appendChild(link);
        }
        link.href = this.defaultMeta.canonical;
    }

    setupStructuredData() {
        // JSON-LD structured data
        const structuredData = {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            "name": "FlowMate",
            "description": "AI destekli kişisel günlük planlayıcı",
            "url": window.location.origin,
            "applicationCategory": "Productivity",
            "operatingSystem": "Web Browser",
            "offers": {
                "@type": "Offer",
                "price": "0",
                "priceCurrency": "USD"
            },
            "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": "4.8",
                "reviewCount": "1250"
            },
            "author": {
                "@type": "Organization",
                "name": "FlowMate Team"
            }
        };

        let script = document.querySelector('script[type="application/ld+json"]');
        if (!script) {
            script = document.createElement('script');
            script.type = 'application/ld+json';
            document.head.appendChild(script);
        }
        script.textContent = JSON.stringify(structuredData, null, 2);
    }

    // Dinamik meta güncelleme
    updatePageMeta(pageMeta) {
        this.updateMetaTags(pageMeta);
    }

    // Sitemap ve robots.txt için
    generateSitemap() {
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
        <loc>${window.location.origin}/</loc>
        <lastmod>${new Date().toISOString()}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>1.0</priority>
    </url>
    <url>
        <loc>${window.location.origin}/app</loc>
        <lastmod>${new Date().toISOString()}</lastmod>
        <changefreq>daily</changefreq>
        <priority>0.9</priority>
    </url>
    <url>
        <loc>${window.location.origin}/dashboard</loc>
        <lastmod>${new Date().toISOString()}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.8</priority>
    </url>
</urlset>`;
        return sitemap;
    }

    generateRobotsTxt() {
        return `User-agent: *
Allow: /
Sitemap: ${window.location.origin}/sitemap.xml`;
    }
}

const seoMetaService = new SEOMetaService();
export default seoMetaService;
