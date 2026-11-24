import React, { useState } from 'react';
import { 
  MapPin, Search, Users, Scissors, Sparkles, Building2, 
  ArrowRight, CheckCircle2, ChevronRight, Store, Phone, 
  Ruler, ExternalLink, ShieldCheck, Heart, Layers, Compass
} from 'lucide-react';

export interface CityData {
  id: string;
  name: string;
  province: 'Punjab' | 'Sindh' | 'KPK' | 'Balochistan' | 'Islamabad & Capital';
  popularStyles: string[];
  fabricPreferences: string[];
  tailorCount: number;
  registeredShops: number;
  cultureDescription: string;
  seoKeywords: string[];
  popularAreas: string[];
}

export const PAKISTAN_CITIES_DIRECTORY: CityData[] = [
  // PUNJAB (18 Cities)
  {
    id: 'lahore',
    name: 'Lahore',
    province: 'Punjab',
    popularStyles: ['Pure Boski Shalwar Kameez', 'Executive 3-Piece Bespoke Suiting', 'Bridal Sherwanis & Prince Coats', 'Designer Kurta Pajama with Velvet Waistcoat'],
    fabricPreferences: ['Authentic Boski Silk 6/8/10 Pound', 'Super 150s & 180s Italian Wool', 'Fine Karandi & Cotton Khaddar', 'High-Count Wash & Wear'],
    tailorCount: 1450,
    registeredShops: 48,
    cultureDescription: 'Lahore stands as the undisputed fashion and cultural capital of Pakistan. From the historic artisan tailoring lanes of Anarkali Bazaar, Ichhra, and Shah Alam Market to the luxury bespoke menswear design houses on MM Alam Road and DHA Phases 1 through 8, Lahori tailoring is distinguished by razor-sharp collar canvas fusing, single-needle precision stitching (ek silai), hand-finished buttonhole eyes, and royal wedding couture.',
    seoKeywords: ['Best tailor in Lahore', 'Bespoke suit tailor Lahore DHA', 'Shalwar Kameez stitching Lahore Anarkali', 'Sherwani tailors MM Alam Road Gulberg', 'Online darzi Lahore', 'Ladies and gents tailor in Lahore Johar Town', 'Top darzee in Lahore Cantt', 'Darzzy tailor network Lahore'],
    popularAreas: ['Gulberg & MM Alam Road', 'DHA Phases 1-8', 'Anarkali Bazaar & Mall Road', 'Ichhra & Model Town', 'Johar Town & Faisal Town']
  },
  {
    id: 'rawalpindi',
    name: 'Rawalpindi',
    province: 'Punjab',
    popularStyles: ['Military Officers Formal Uniforms', 'Executive 3-Piece Suiting', 'Classic Stiff Ban Shalwar Kameez', 'Safari & Trench Coats'],
    fabricPreferences: ['British Worsted Wool', 'Tropical Suiting Blends', 'Egyptian Giza Cotton Lattha', 'Wrinkle-Free Poly-Viscose'],
    tailorCount: 820,
    registeredShops: 32,
    cultureDescription: 'Renowned for surgical precision and diplomatic formal wear, Rawalpindi’s Saddar and Bank Road tailoring masters specialize in executive corporate suiting, double-breasted blazers, and crisp cotton Shalwar Kameez with standing military ban collars. The city’s craftsmen cater to armed forces headquarters, corporate executives, and northern travelers.',
    seoKeywords: ['Tailors in Rawalpindi Saddar', 'Suit stitching Rawalpindi Bank Road', 'Gents tailor Commercial Market Rawalpindi', 'Rawalpindi bespoke tailoring', 'Best darzi in Rawalpindi Bahria Town', 'Darzy tailors Rawalpindi'],
    popularAreas: ['Saddar & Bank Road', 'Commercial Market Satellite Town', 'Bahria Town Phases 1-8', 'Raja Bazaar & Purana Qila', 'Peshawar Road & Westridge']
  },
  {
    id: 'faisalabad',
    name: 'Faisalabad',
    province: 'Punjab',
    popularStyles: ['Pure Cotton Shalwar Kameez', 'Wholesale Fabric Stitching', 'Boutique Ladies Suits', 'Casual Lawn Kurtas'],
    fabricPreferences: ['Faisalabad 100% Organic Cotton', 'Desi Loomed Khaddar', 'High-Density Lattha', 'Printed Lawn & Jacquard'],
    tailorCount: 1100,
    registeredShops: 36,
    cultureDescription: 'The textile powerhouse of Pakistan, Faisalabad possesses an immense tailoring heritage fueled by direct access to wholesale cloth manufacturing (Clock Tower Eight Bazaars). Tailoring here emphasizes volume efficiency, pure cotton mastery, and structural durability.',
    seoKeywords: ['Best tailor in Faisalabad', 'D-Ground tailors Faisalabad', 'Wholesale cloth stitching Faisalabad', 'Clock Tower darzi Faisalabad', 'Ladies boutique tailor Faisalabad', 'Darzzy Faisalabad'],
    popularAreas: ['D-Ground People’s Colony', 'Clock Tower Bazaars (Katchery, Rail, Chiniot)', 'Jaranwala Road', 'Madina Town & Susan Road', 'Samanabad']
  },
  {
    id: 'multan',
    name: 'Multan',
    province: 'Punjab',
    popularStyles: ['Multani Hand Embroidery Kurtas', 'Light Summer Shalwar Kameez', 'Blue Pottery Motif Waistcoats', 'Sozni & Kacha Tanka Silai'],
    fabricPreferences: ['Multani Khaddar', 'Super-Fine Giza Cotton', 'Airy Lawn & Voile', 'Loomed Linen'],
    tailorCount: 650,
    registeredShops: 24,
    cultureDescription: 'Famous for its historic Sufi culture and intricate hand embroidery, Multan tailors craft breathable, heat-resilient summer cottons and exquisite hand-stitched necklines (Sozni, Kacha Tanka, and mirror embellishments) designed for desert summer climates.',
    seoKeywords: ['Tailors in Multan Cantt', 'Multani embroidery kurta tailoring', 'Multan Shalwar Kameez stitching', 'Bespoke tailor Gulgasht Multan', 'Best darzi Multan Hussain Agahi', 'Darzzy Multan'],
    popularAreas: ['Gulgasht Colony', 'Multan Cantt & Mall Road', 'Hussain Agahi Bazaar', 'Bosan Road & New Multan', 'Chowk Kutchery']
  },
  {
    id: 'gujranwala',
    name: 'Gujranwala',
    province: 'Punjab',
    popularStyles: ['Heavy Stitched Shalwar Kameez', 'Wedding Waistcoats', 'Double-Needle (Double Silai) Suits', 'Classic Punjabi Kurta Pajama'],
    fabricPreferences: ['Heavyweight Pure Cotton', 'Boski Silk', 'Stiff Finish Wash & Wear', 'Embroidered Velvet'],
    tailorCount: 580,
    registeredShops: 22,
    cultureDescription: 'Gujranwala is famous for robust, double-needle stitched traditional Shalwar Kameez with bold chest pockets, reinforced seams, and stiff standing collars favored by industrialist business families and athletes.',
    seoKeywords: ['Tailor in Gujranwala Satellite Town', 'Gujranwala gents tailoring', 'Model Town tailor Gujranwala', 'Boski stitching Gujranwala', 'Best darzi in Gujranwala Cantt', 'Darzzy Gujranwala'],
    popularAreas: ['Satellite Town', 'Model Town', 'GT Road Market', 'Civil Lines & Cantt Area', 'Wapda Town']
  },
  {
    id: 'sialkot',
    name: 'Sialkot',
    province: 'Punjab',
    popularStyles: ['Export Quality Blazers', 'Leather Jackets & Alterations', 'Modern European Cut Suits', 'Contemporary Shalwar Kameez'],
    fabricPreferences: ['Imported English Wool', 'Genuine Leather & Suede', 'Cotton Satin & Twill', 'Microfiber'],
    tailorCount: 490,
    registeredShops: 19,
    cultureDescription: 'With its global export manufacturing expertise, Sialkot’s tailors possess master pattern-cutting skills for sports apparel, European blazers, leather coats, and contemporary bespoke menswear.',
    seoKeywords: ['Best tailor in Sialkot Cantt', 'Blazer stitching Sialkot Paris Road', 'Leather alteration tailor Sialkot', 'Sialkot bespoke darzi', 'Darzzy Sialkot'],
    popularAreas: ['Paris Road', 'Sialkot Cantt', 'Kutchery Road', 'Model Town', 'Rangpura']
  },
  {
    id: 'bahawalpur',
    name: 'Bahawalpur',
    province: 'Punjab',
    popularStyles: ['Royal Nawab Style Sherwanis', 'Chunnat Shalwar', 'Pure Boski & Raw Silk Suits', 'Embroidered Zari Waistcoats'],
    fabricPreferences: ['Pure Boski 6/8/10 Pound', 'Chunri Silk', 'Raw Silk', 'Fine Bahawalpur Khaddar'],
    tailorCount: 380,
    registeredShops: 15,
    cultureDescription: 'Home to the former royal princely State of Bahawalpur, tailoring here preserves opulent Nawabi styles, authentic Boski cutting, wide multi-pleated ghera shalwars, and traditional gold thread zari embroidery.',
    seoKeywords: ['Tailor in Bahawalpur Model Town', 'Royal sherwani Bahawalpur', 'Circular Road tailors Bahawalpur', 'Darzi in Bahawalpur Cantt', 'Darzzy Bahawalpur'],
    popularAreas: ['Model Town A & B', 'Circular Road', 'Dubai Chowk', 'Cantt Area', 'Shahi Bazaar']
  },
  {
    id: 'gujrat',
    name: 'Gujrat',
    province: 'Punjab',
    popularStyles: ['Overseas Pakistani Custom Fits', 'Modern Slim-Fit Shalwar Kameez', 'Corporate 2-Piece Suits'],
    fabricPreferences: ['Imported Wash & Wear', 'Pure Linen', 'Cashmere Wool Blends', 'Hard Finish Cotton'],
    tailorCount: 340,
    registeredShops: 14,
    cultureDescription: 'Caters heavily to the Pakistani diaspora residing across the UK, Norway, and Europe who require international sizing accuracy combined with classic Pakistani formal wear.',
    seoKeywords: ['Tailor in Gujrat city', 'Overseas Pakistani tailor Gujrat', 'Court Road tailor Gujrat', 'Bespoke darzi Gujrat', 'Darzzy Gujrat'],
    popularAreas: ['Court Road & Kutchery Chowk', 'Circular Road', 'Rehman Shaheed Road', 'Jalalpur Jattan Chowk']
  },
  {
    id: 'sahiwal',
    name: 'Sahiwal',
    province: 'Punjab',
    popularStyles: ['Classic Cotton Shalwar Kameez', 'Everyday Casual Kurtas', 'Lightweight Waistcoats'],
    fabricPreferences: ['Pure Sahiwal Cotton', 'Soft Blended Fabrics', 'Desi Khaddar'],
    tailorCount: 260,
    registeredShops: 11,
    cultureDescription: 'Clean, comfortable everyday stitching with emphasis on durable seams and breathable fabric performance in agricultural central Punjab.',
    seoKeywords: ['Best tailor in Sahiwal', 'Farid Town tailor Sahiwal', 'Sahiwal gents stitching', 'Darzi in Sahiwal', 'Darzzy Sahiwal'],
    popularAreas: ['Farid Town', 'High Street', 'Mission Chowk', 'Girls College Road']
  },
  {
    id: 'dera-ghazi-khan',
    name: 'Dera Ghazi Khan',
    province: 'Punjab',
    popularStyles: ['Wide Ghera Shalwars', 'Balochi-Influenced Kurtas', 'Heavy Winter Khaddar Suits'],
    fabricPreferences: ['Coarse Handloom Khaddar', 'Cotton Karandi', 'Heavy Wash & Wear'],
    tailorCount: 220,
    registeredShops: 9,
    cultureDescription: 'A historic crossroads connecting Punjab, Balochistan, and KPK, featuring spacious traditional cuts, wide cuffs, and heavy reinforced seams.',
    seoKeywords: ['Tailor in DG Khan', 'Shalwar Kameez stitching Dera Ghazi Khan', 'DG Khan model town darzi', 'Darzzy DG Khan'],
    popularAreas: ['Model Town', 'Block 1-10', 'Jampur Road', 'Taunsa Chowk']
  },
  {
    id: 'rahim-yar-khan',
    name: 'Rahim Yar Khan',
    province: 'Punjab',
    popularStyles: ['Saraiki Traditional Shalwar Kameez', 'Lightweight Cotton Suits', 'Wedding Kurta Pajama'],
    fabricPreferences: ['Soft Voile', 'Egyptian Giza Cotton', 'Fine Lawn'],
    tailorCount: 290,
    registeredShops: 12,
    cultureDescription: 'Specializes in airy summer stitching and Saraiki cultural neck designs suited for southern desert temperatures.',
    seoKeywords: ['Tailors in Rahim Yar Khan', 'RYK city tailor shop', 'Model Town tailor RYK', 'Darzi in Rahim Yar Khan', 'Darzzy RYK'],
    popularAreas: ['Model Town', 'Shahi Road', 'City Centre Bazaar', 'Gulshan-e-Iqbal']
  },
  {
    id: 'okara',
    name: 'Okara',
    province: 'Punjab',
    popularStyles: ['Classic Punjabi Shalwar Kameez', 'Embroidered Kurta', 'Waistcoat Sets'],
    fabricPreferences: ['Pure White Lattha', 'Heavy Cotton', 'Wash & Wear'],
    tailorCount: 190,
    registeredShops: 8,
    cultureDescription: 'Traditional Punjabi tailoring focused on deep collar points and crisp white Lattha stitching.',
    seoKeywords: ['Tailor in Okara', 'Okara Cantt tailoring shop', 'Gents tailor Okara', 'Darzzy Okara'],
    popularAreas: ['Mandir Road', 'Cantt Area', 'Faisalabad Road', 'Ghala Mandi']
  },
  {
    id: 'sheikhupura',
    name: 'Sheikhupura',
    province: 'Punjab',
    popularStyles: ['Traditional Shalwar Kameez', 'Wedding Suits', 'Kurta Pajama'],
    fabricPreferences: ['Cotton Karandi', 'Boski', 'Wash & Wear'],
    tailorCount: 210,
    registeredShops: 9,
    cultureDescription: 'Proximity to Lahore gives Sheikhupura tailors modern styling at affordable neighborhood workshop rates.',
    seoKeywords: ['Tailors in Sheikhupura', 'Sheikhupura city darzi', 'Bespoke tailor Sheikhupura', 'Darzzy Sheikhupura'],
    popularAreas: ['Housing Colony', 'Main Bazaar', 'Sargodha Road', 'Lahore Road']
  },
  {
    id: 'sargodha',
    name: 'Sargodha',
    province: 'Punjab',
    popularStyles: ['Airforce Style Crisp Fitting', 'Classic Shalwar Kameez', 'Winter Tweed Waistcoats'],
    fabricPreferences: ['Fine Cotton', 'Tweed & Wool', 'Poly-Cotton'],
    tailorCount: 310,
    registeredShops: 13,
    cultureDescription: 'Known as the City of Eagles, tailoring here features military-grade sharp collar pressing and clean symmetry.',
    seoKeywords: ['Tailors in Sargodha', 'Sargodha Cantt gents tailor', 'University Road tailor Sargodha', 'Darzi in Sargodha', 'Darzzy Sargodha'],
    popularAreas: ['University Road', 'Satellite Town', 'Sargodha Cantt', 'Liaquat Market']
  },
  {
    id: 'kasur',
    name: 'Kasur',
    province: 'Punjab',
    popularStyles: ['Punjabi Kurta Chadar', 'Traditional Shalwar Kameez', 'Leather Accessories Fitting'],
    fabricPreferences: ['Desi Khaddar', 'Boski Silk', 'Loom Cotton'],
    tailorCount: 170,
    registeredShops: 7,
    cultureDescription: 'Centuries-old folk tailoring tradition famous for Bulleh Shah cultural kurtas and durable leather craftsmanship.',
    seoKeywords: ['Tailor in Kasur', 'Kasur city darzi', 'Traditional kurta Kasur', 'Darzzy Kasur'],
    popularAreas: ['Railway Road', 'Kot Ghulam Muhammad', 'Niaz Nagar', 'Main Bazaar']
  },
  {
    id: 'jhang',
    name: 'Jhang',
    province: 'Punjab',
    popularStyles: ['Heer Ranjha Traditional Attire', 'Loose Fit Cotton Shalwars', 'Winter Chadar & Kurta'],
    fabricPreferences: ['Pure Khaddar', 'Latha', 'Karandi'],
    tailorCount: 180,
    registeredShops: 8,
    cultureDescription: 'Rich historic Sufi styling with expansive shalwar pleated gathers and deep shoulder drop cuts.',
    seoKeywords: ['Tailors in Jhang', 'Jhang city tailoring shop', 'Desi kurta tailor Jhang', 'Darzzy Jhang'],
    popularAreas: ['Shaheed Road', 'Saddar Bazaar', 'Gojra Road', 'Ayub Chowk']
  },
  {
    id: 'toba-tek-singh',
    name: 'Toba Tek Singh',
    province: 'Punjab',
    popularStyles: ['Simple Everyday Shalwar Kameez', 'Cotton Kurtas'],
    fabricPreferences: ['100% Pure Cotton', 'Wash & Wear'],
    tailorCount: 140,
    registeredShops: 6,
    cultureDescription: 'Neat, practical, and highly affordable stitching for agricultural and town professionals.',
    seoKeywords: ['Tailor in Toba Tek Singh', 'Toba city darzi', 'Shalwar Kameez Toba', 'Darzzy Toba Tek Singh'],
    popularAreas: ['Main Bazaar', 'Housing Colony', 'Rajana Road', 'Railway Road']
  },
  {
    id: 'khanewal',
    name: 'Khanewal',
    province: 'Punjab',
    popularStyles: ['Cotton Shalwar Kameez', 'Executive Waistcoats'],
    fabricPreferences: ['Cotton Blend', 'Wash & Wear'],
    tailorCount: 150,
    registeredShops: 6,
    cultureDescription: 'Central rail junction town blending Multani summer cuts with central Punjab crisp tailoring.',
    seoKeywords: ['Tailors in Khanewal', 'Khanewal city tailor', 'Gents tailor Khanewal', 'Darzzy Khanewal'],
    popularAreas: ['Civil Lines', 'Block 1-5', 'Lahore Road', 'Ayub Chowk']
  },

  // SINDH (9 Cities)
  {
    id: 'karachi',
    name: 'Karachi',
    province: 'Sindh',
    popularStyles: ['Lightweight Lawn & Voile Suits', 'Corporate Executive 2-Piece Suits', 'Kurta Pajama for Karachi Humidity', 'Tariq Road Designer Wedding Wear'],
    fabricPreferences: ['Breathable Lawn', 'Micro-Poly Wash & Wear', 'Italian Tropical Wool', 'Linen Blend'],
    tailorCount: 2200,
    registeredShops: 65,
    cultureDescription: 'Pakistan’s largest metropolis, Karachi tailoring ranges from high-end bespoke suit tailors in Saddar and Clifton to bustling designer boutiques in Tariq Road, Bahadurabad, and Hyderi. Coastal humidity demands ultra-lightweight interfacing and breathable stitching.',
    seoKeywords: ['Best tailor in Karachi', 'Tariq Road gents tailor Karachi', 'Suit stitching Saddar Karachi', 'DHA Karachi bespoke tailor', 'Ladies tailor Bahadurabad Karachi', 'Online darzi Karachi', 'Top darzee Karachi Clifton', 'Darzzy Karachi'],
    popularAreas: ['Tariq Road & Bahadurabad', 'DHA & Clifton', 'Saddar Bohri Bazaar', 'Gulshan-e-Iqbal & Gulistan-e-Jauhar', 'North Nazimabad & Hyderi']
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    province: 'Sindh',
    popularStyles: ['Sindhi Ajrak Motif Kurtas', 'Resham Embroidery Gala', 'Lightweight Shalwar Kameez', 'Bangles Match Outfits'],
    fabricPreferences: ['Sindhi Ajrak Block Print', 'Pure Cotton', 'Soft Wash & Wear', 'Lawn'],
    tailorCount: 620,
    registeredShops: 26,
    cultureDescription: 'Hyderabad’s historic bazaars (Resham Gali and Shahi Bazaar) specialize in rich Sindhi cultural gala stitching, mirror work integration, and comfortable summer fits.',
    seoKeywords: ['Tailors in Hyderabad Sindh', 'Resham Gali tailor Hyderabad', 'Sindhi kurta stitching Hyderabad', 'Latifabad tailor shop', 'Best darzi Hyderabad', 'Darzzy Hyderabad'],
    popularAreas: ['Latifabad Units 1-12', 'Qasimabad', 'Shahi Bazaar & Resham Gali', 'Saddar Cantt', 'Auto Bhan Road']
  },
  {
    id: 'sukkur',
    name: 'Sukkur',
    province: 'Sindh',
    popularStyles: ['Traditional Sindhi Shalwar Kameez', 'Simple Summer Kurtas', 'Ajrak Waistcoats'],
    fabricPreferences: ['Pure Cotton', 'Sindhi Ajrak', 'Loom Khaddar'],
    tailorCount: 310,
    registeredShops: 12,
    cultureDescription: 'Historic river port city with master tailors proficient in traditional wide Sindhi trousers and intricate button work.',
    seoKeywords: ['Best tailor in Sukkur', 'Sukkur city tailoring shop', 'Sindhi darzi Sukkur', 'Darzzy Sukkur'],
    popularAreas: ['Military Road', 'Minara Road', 'Sarafa Bazaar', 'Barrage Colony']
  },
  {
    id: 'larkana',
    name: 'Larkana',
    province: 'Sindh',
    popularStyles: ['Traditional Sindhi Topi & Kurta Matching', 'Kameez Shalwar', 'Embroidered Waistcoats'],
    fabricPreferences: ['Sindhi Ajrak', 'Pure Cotton', 'Wash & Wear'],
    tailorCount: 240,
    registeredShops: 10,
    cultureDescription: 'Renowned for hand-embellished traditional necklines and classic Sindhi political attire.',
    seoKeywords: ['Tailors in Larkana', 'Larkana city darzi', 'Sindhi kurta tailor Larkana', 'Darzzy Larkana'],
    popularAreas: ['VIP Road', 'Bank Square', 'Resham Gali', 'Station Road']
  },
  {
    id: 'mirpur-khas',
    name: 'Mirpur Khas',
    province: 'Sindh',
    popularStyles: ['Sindhi Shalwar Kameez', 'Summer Kurtas', 'Thari Embroidery Stitching'],
    fabricPreferences: ['Soft Cotton', 'Ajrak', 'Chiffon Lining'],
    tailorCount: 180,
    registeredShops: 7,
    cultureDescription: 'Gateway to the Thar desert, blending vibrant Thari mirror embroidery with everyday comfortable tailoring.',
    seoKeywords: ['Tailor in Mirpur Khas', 'Mirpur Khas gents tailor', 'Thari embroidery stitching', 'Darzzy Mirpur Khas'],
    popularAreas: ['Main Bazaar', 'Satellite Town', 'Station Road', 'Baldia Colony']
  },
  {
    id: 'nawabshah',
    name: 'Nawabshah',
    province: 'Sindh',
    popularStyles: ['Cotton Shalwar Kameez', 'Traditional Sindhi Attire'],
    fabricPreferences: ['100% Breathable Cotton', 'Wash & Wear'],
    tailorCount: 190,
    registeredShops: 8,
    cultureDescription: 'Tailors focus on surviving peak summer temperatures with ultra-light inner fusings and open collars.',
    seoKeywords: ['Tailors in Nawabshah', 'Nawabshah city darzi', 'Gents tailoring Nawabshah', 'Darzzy Nawabshah'],
    popularAreas: ['Masjid Road', 'Society Area', 'Chakra Bazaar', 'Station Road']
  },
  {
    id: 'khairpur',
    name: 'Khairpur',
    province: 'Sindh',
    popularStyles: ['Royal Talpur Nawab Cuts', 'Ajrak & Silk Waistcoats', 'Shalwar Kameez'],
    fabricPreferences: ['Raw Silk', 'Pure Boski', 'Khairpur Loom Cotton'],
    tailorCount: 160,
    registeredShops: 7,
    cultureDescription: 'Preserves the princely State of Khairpur’s Talpur Nawabi style, characterized by rich fabric selections and regal collars.',
    seoKeywords: ['Tailor in Khairpur', 'Khairpur royal tailoring', 'Khairpur Mirs darzi', 'Darzzy Khairpur'],
    popularAreas: ['Mall Road', 'Shahi Bazaar', 'Kutchery Road', 'Station Road']
  },
  {
    id: 'badin',
    name: 'Badin',
    province: 'Sindh',
    popularStyles: ['Coastal Sindhi Attire', 'Loose Cotton Kurtas'],
    fabricPreferences: ['Lawn Cotton', 'Ajrak'],
    tailorCount: 120,
    registeredShops: 5,
    cultureDescription: 'Relaxed coastal cuts built for humid delta breezes and everyday ease.',
    seoKeywords: ['Tailor in Badin', 'Badin city darzi', 'Sindhi tailoring Badin', 'Darzzy Badin'],
    popularAreas: ['Main Bazaar', 'Seerani Road', 'Kadhan Road', 'Railway Station Road']
  },
  {
    id: 'jacobabad',
    name: 'Jacobabad',
    province: 'Sindh',
    popularStyles: ['Loose Cotton Shalwar Kameez', 'Double Pocket Shirts'],
    fabricPreferences: ['Fine White Lattha', 'Pure Voile'],
    tailorCount: 130,
    registeredShops: 5,
    cultureDescription: 'The hottest city in Pakistan requires specialized tailoring with no polyester, loose sleeves, and wide neck halas.',
    seoKeywords: ['Tailors in Jacobabad', 'Jacobabad cotton suit stitching', 'Jacobabad darzi', 'Darzzy Jacobabad'],
    popularAreas: ['Tower Road', 'Shahi Bazaar', 'Family Line', 'DC Office Road']
  },

  // KPK (9 Cities)
  {
    id: 'peshawar',
    name: 'Peshawar',
    province: 'KPK',
    popularStyles: ['Peshawari Kurta with Stiff Collar', 'Swati Patti Embroidered Waistcoats', 'Peshawari Chappal Match Suits', 'Heavy Fabric Winter Attire'],
    fabricPreferences: ['Pure Boski Silk', 'Khyber Woolen Tweed', 'Peshawari Karandi', 'High-Count Wash & Wear'],
    tailorCount: 950,
    registeredShops: 38,
    cultureDescription: 'Peshawar is world-renowned for masculine, regal traditional cuts. Khyber Bazaar and Saddar masters produce world-class Peshawari ban collars, sharp shoulder teeras, and heavy pure woolen waskats paired with traditional Swati motifs.',
    seoKeywords: ['Best tailor in Peshawar Saddar', 'Peshawari kurta stitching Khyber Bazaar', 'Swati waskat tailor Peshawar', 'University Town tailor Peshawar', 'Peshawar gents bespoke', 'Online darzi Peshawar', 'Darzzy Peshawar'],
    popularAreas: ['Peshawar Saddar', 'Khyber Bazaar & Qissa Khwani', 'University Town & Hayatabad', 'Gulbahar', 'Warsak Road']
  },
  {
    id: 'abbottabad',
    name: 'Abbottabad',
    province: 'KPK',
    popularStyles: ['PMA Military Precision Uniforms', 'Executive Suiting', 'Woolen Waistcoats & Overcoats', 'Warm Shalwar Kameez'],
    fabricPreferences: ['Pure British & Italian Wool', 'Corduroy', 'Tweed', 'Heavy Cotton'],
    tailorCount: 380,
    registeredShops: 16,
    cultureDescription: 'Pine city tailoring influenced by the Pakistan Military Academy (PMA Kakul) and hill station climate, demanding military-grade symmetry and warm woolen cuts.',
    seoKeywords: ['Tailors in Abbottabad Cantt', 'Suit stitching Abbottabad', 'PMA Kakul tailor Abbottabad', 'Mansehra Road tailor Abbottabad', 'Darzzy Abbottabad'],
    popularAreas: ['Cantt Bazaar', 'Mansehra Road', 'Jinnahabad', 'Mandian', 'Supply Area']
  },
  {
    id: 'mardan',
    name: 'Mardan',
    province: 'KPK',
    popularStyles: ['Pashtun Traditional Shalwar Kameez', 'Embroidered Waskat', 'White Cotton Suits'],
    fabricPreferences: ['Boski Silk', 'Fine Khaddar', 'High Quality Wash & Wear'],
    tailorCount: 420,
    registeredShops: 17,
    cultureDescription: 'Rich Pashtun hospitality culture with master craftsmen delivering deep-cut pockets, crisp standing collars, and royal wedding waistcoats.',
    seoKeywords: ['Best tailor in Mardan', 'Mardan city gents tailoring', 'Bank Road tailor Mardan', 'Darzi in Mardan', 'Darzzy Mardan'],
    popularAreas: ['Bank Road', 'Bikers Market', 'Shamsi Road', 'Cantt Area', 'Nowshera Road']
  },
  {
    id: 'swat',
    name: 'Swat (Mingora)',
    province: 'KPK',
    popularStyles: ['Swati Hand Embroidery Kurtas', 'Woolen Shawl Match Suits', 'Peshawari Cut'],
    fabricPreferences: ['Swati Wool', 'Hand-loomed Patti', 'Heavy Cotton Karandi'],
    tailorCount: 340,
    registeredShops: 14,
    cultureDescription: 'Celebrated for the world-famous Swati patti hand embroidery on woolen collars, cuffs, and front patti panels.',
    seoKeywords: ['Tailor in Swat Mingora', 'Swati embroidery tailor', 'Mingora tailor shop Swat', 'Darzzy Swat'],
    popularAreas: ['Main Bazaar Mingora', 'New Road', 'Saidu Sharif', 'Kanju Township']
  },
  {
    id: 'kohat',
    name: 'Kohat',
    province: 'KPK',
    popularStyles: ['Kohati Traditional Shalwar Kameez', 'Chappal Match Kurtas', 'Winter Waistcoats'],
    fabricPreferences: ['Heavy Cotton', 'Boski', 'Wool Tweed'],
    tailorCount: 210,
    registeredShops: 9,
    cultureDescription: 'Bordering southern KPK, famous for authentic Kohati chappal pairings and durable daily wear.',
    seoKeywords: ['Tailors in Kohat', 'Kohat Cantt tailor', 'Bespoke tailor Kohat', 'Darzzy Kohat'],
    popularAreas: ['Main Bazaar', 'Kohat Cantt', 'Pindi Road', 'KDA Kohat']
  },
  {
    id: 'nowshera',
    name: 'Nowshera',
    province: 'KPK',
    popularStyles: ['Military Uniform Alterations', 'Traditional Pashtun Suits', 'Waistcoats'],
    fabricPreferences: ['Tropical Suiting', 'Cotton Wash & Wear'],
    tailorCount: 220,
    registeredShops: 9,
    cultureDescription: 'Cantonment tailoring excellence servicing service personnel and local families alike.',
    seoKeywords: ['Tailor in Nowshera Cantt', 'Nowshera tailoring shop', 'Gents tailor Nowshera', 'Darzzy Nowshera'],
    popularAreas: ['Nowshera Cantt', 'Shobra Chowk', 'GT Road Market', 'Hakimabad']
  },
  {
    id: 'charsadda',
    name: 'Charsadda',
    province: 'KPK',
    popularStyles: ['Charsadda Handloom Khaddar Suits', 'Khamta Fabric Stitching', 'Pashtun Kurtas'],
    fabricPreferences: ['Charsadda Handloom Khamta', 'Pure Khaddar', 'Boski'],
    tailorCount: 260,
    registeredShops: 11,
    cultureDescription: 'World-famous for Charsadda Khamta (pure handloom organic cotton) with unmatched artisan stitching.',
    seoKeywords: ['Charsadda khaddar tailoring', 'Best tailor in Charsadda', 'Khamta suit stitching', 'Darzzy Charsadda'],
    popularAreas: ['Main Bazaar', 'Tangi Road', 'Utmanzai', 'Farooq Azam Chowk']
  },
  {
    id: 'dera-ismail-khan',
    name: 'Dera Ismail Khan',
    province: 'KPK',
    popularStyles: ['Saraiki-Pashtun Fusion Kurtas', 'Wide Shalwars', 'Winter Chadar Sets'],
    fabricPreferences: ['Cotton Karandi', 'Pure Khaddar', 'Wash & Wear'],
    tailorCount: 230,
    registeredShops: 10,
    cultureDescription: 'Fusion of Pashtun and Saraiki tailoring aesthetics along the banks of the Indus River.',
    seoKeywords: ['Tailors in DI Khan', 'Dera Ismail Khan tailoring shop', 'DI Khan gents darzi', 'Darzzy DI Khan'],
    popularAreas: ['Topanwala Chowk', 'Circular Road', 'Cantt Area', 'Commissionery Road']
  },
  {
    id: 'mansehra',
    name: 'Mansehra',
    province: 'KPK',
    popularStyles: ['Warm Woolen Shalwar Kameez', 'Swati Waistcoats', 'Heavy Jackets'],
    fabricPreferences: ['Patti Wool', 'Heavy Karandi', 'Cashmere'],
    tailorCount: 200,
    registeredShops: 8,
    cultureDescription: 'Alpine hill gateway tailoring specializing in cold-weather layered menswear.',
    seoKeywords: ['Tailor in Mansehra', 'Mansehra city darzi', 'Woolen suit stitching Mansehra', 'Darzzy Mansehra'],
    popularAreas: ['Shinkiary Road', 'Main Bazaar', 'Karakoram Highway Market', 'Abbottabad Road']
  },

  // BALOCHISTAN (3 Cities)
  {
    id: 'quetta',
    name: 'Quetta',
    province: 'Balochistan',
    popularStyles: ['Traditional Balochi Pashk with Gichin & Dochi Embroidery', 'Wide Pleated Balochi Shalwar (Ghair Wali)', 'Kandahari Collar Kurtas', 'Heavy Woolen Overcoats'],
    fabricPreferences: ['Balochi Handloom Cotton', 'Kandahari Silk', 'Quetta Imported Wool', 'Heavy Tweed'],
    tailorCount: 520,
    registeredShops: 22,
    cultureDescription: 'Quetta features magnificent tribal embroidery styles (Balochi Gichin, Dochi, Mosom) requiring master artisan needlecraft, paired with iconic wide multi-meter Balochi shalwars and Kandahari necklines.',
    seoKeywords: ['Best tailor in Quetta', 'Balochi embroidery suit stitching Quetta', 'Kandahari kurta tailor Quetta', 'Quetta Cantt gents tailor', 'Liaquat Bazaar tailor Quetta', 'Online darzi Quetta', 'Darzzy Quetta'],
    popularAreas: ['Liaquat Bazaar & Suraj Ganj', 'Quetta Cantt', 'Jinnah Road', 'Manojan Road', 'Shahrah-e-Iqbal']
  },
  {
    id: 'gwadar',
    name: 'Gwadar',
    province: 'Balochistan',
    popularStyles: ['Makrani Traditional Attire', 'Light Coastal Cotton Suits', 'Arabic-Influenced Kurtas'],
    fabricPreferences: ['Breathable Lawn', 'Gulf Arabic Suiting', 'Linen'],
    tailorCount: 110,
    registeredShops: 5,
    cultureDescription: 'Port city blending Makrani coastal heritage with modern Arabian Gulf fashion influences.',
    seoKeywords: ['Tailors in Gwadar port', 'Gwadar city tailoring', 'Makrani suit tailor Gwadar', 'Darzzy Gwadar'],
    popularAreas: ['Airport Road', 'Shahi Bazaar', 'Marine Drive Area', 'Old Town']
  },
  {
    id: 'turbat',
    name: 'Turbat',
    province: 'Balochistan',
    popularStyles: ['Authentic Kech Balochi Pashk', 'Hand Embroidered Cuffs & Pockets', 'Light Summer Wear'],
    fabricPreferences: ['Pure Cotton', 'Chiffon', 'Silk Thread'],
    tailorCount: 130,
    registeredShops: 6,
    cultureDescription: 'The heart of Kech cultural needlework, celebrated for world-class intricate geometric Balochi stitching.',
    seoKeywords: ['Tailor in Turbat', 'Kech Balochi embroidery Turbat', 'Turbat tailoring shop', 'Darzzy Turbat'],
    popularAreas: ['Main Bazaar', 'Kech Road', 'Cinema Chowk', 'Absor Area']
  },

  // ISLAMABAD & CAPITAL DIVISION (5 Cities)
  {
    id: 'islamabad',
    name: 'Islamabad',
    province: 'Islamabad & Capital',
    popularStyles: ['Executive 3-Piece Bespoke Suiting', 'Diplomatic Tuxedos', 'Luxury Boski & Silk Shalwar Kameez', 'Bespoke Prince Coats'],
    fabricPreferences: ['Ermenegildo Zegna & Loro Piana Wool', 'Pure Boski 10 Pound', 'Egyptian Cotton', 'Pure Cashmere'],
    tailorCount: 780,
    registeredShops: 42,
    cultureDescription: 'Pakistan’s federal capital is home to diplomats, parliamentarians, and corporate executives. Tailoring in sectors F-6, F-7, and Blue Area represents international high-end bespoke sartorial perfection with master hand stitching.',
    seoKeywords: ['Best tailor in Islamabad F-7', 'Bespoke suit tailor Islamabad Blue Area', 'Executive tailoring F-6 Markaz', 'Shalwar Kameez tailor Islamabad G-9', 'Luxury designer tailor Islamabad DHA', 'Online darzi Islamabad', 'Darzee Islamabad', 'Darzzy Islamabad'],
    popularAreas: ['Blue Area & Jinnah Avenue', 'F-7 Markaz (Jinnah Super)', 'F-6 Markaz (Super Market)', 'G-9 Markaz (Karachi Company)', 'DHA Islamabad & Bahria Town']
  },
  {
    id: 'jhelum',
    name: 'Jhelum',
    province: 'Islamabad & Capital',
    popularStyles: ['Expatriate Custom Fits', 'Modern Slim Cut Shalwar Kameez', 'Waistcoats'],
    fabricPreferences: ['Imported Italian Blends', 'Pure Cotton Lattha', 'Wash & Wear'],
    tailorCount: 270,
    registeredShops: 12,
    cultureDescription: 'Known as the City of Soldiers & UK Expatriates, requiring crisp military crease pressing and modern European fits.',
    seoKeywords: ['Tailors in Jhelum Cantt', 'Jhelum city bespoke darzi', 'Expatriate tailor Jhelum', 'Darzzy Jhelum'],
    popularAreas: ['Civil Lines', 'Jhelum Cantt', 'Kazim Kamal Road', 'Shandar Chowk']
  },
  {
    id: 'attock',
    name: 'Attock',
    province: 'Islamabad & Capital',
    popularStyles: ['Traditional Attock Shalwar Kameez', 'Pashtun-Punjabi Hybrid Cuts', 'Waistcoats'],
    fabricPreferences: ['Heavy Cotton', 'Boski Silk', 'Karandi'],
    tailorCount: 190,
    registeredShops: 8,
    cultureDescription: 'Historic gateway city uniting northern Punjab and KPK styling sensibilities.',
    seoKeywords: ['Tailor in Attock city', 'Attock Cantt gents tailor', 'Shalwar Kameez Attock', 'Darzzy Attock'],
    popularAreas: ['Attock Cantt', 'Main Bazaar', 'Kamra Road', 'Civil Bazaar']
  },
  {
    id: 'taxila',
    name: 'Taxila',
    province: 'Islamabad & Capital',
    popularStyles: ['Classic Shalwar Kameez', 'Industrial Corporate Uniforms', 'Executive Suits'],
    fabricPreferences: ['Heavy Duty Cotton', 'Poly-Viscose', 'Wash & Wear'],
    tailorCount: 180,
    registeredShops: 7,
    cultureDescription: 'Historic Gandhara UNESCO site with modern heavy engineering industry tailoring demands.',
    seoKeywords: ['Tailors in Taxila', 'HIT Taxila uniform tailor', 'Taxila city darzi', 'Darzzy Taxila'],
    popularAreas: ['Faisal Shaheed Road', 'HIT Cantt', 'Museum Road', 'Timber Market']
  },
  {
    id: 'wah-cantt',
    name: 'Wah Cantt',
    province: 'Islamabad & Capital',
    popularStyles: ['Military Precision Uniforms', 'Formal Suits', 'Crisp Shalwar Kameez'],
    fabricPreferences: ['Fine Wool', 'Cotton Twill', 'Wash & Wear'],
    tailorCount: 220,
    registeredShops: 10,
    cultureDescription: 'Ordnance city with stringent requirements for straight lines, military collar stiffness, and pocket symmetry.',
    seoKeywords: ['Tailor in Wah Cantt', 'Lalarukh tailor Wah Cantt', 'POF Wah Cantt uniform tailor', 'Darzzy Wah Cantt'],
    popularAreas: ['Lalarukh', 'Aslam Market', 'Officers Colony', 'Baroot Road']
  }
];

export const CitiesPage: React.FC<{ 
  onLoginClick: () => void;
  onSelectCityFilter?: (cityName: string) => void;
}> = ({ onLoginClick, onSelectCityFilter }) => {
  const [selectedProvince, setSelectedProvince] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<CityData | null>(null);

  const provinces = ['All', 'Punjab', 'Sindh', 'KPK', 'Balochistan', 'Islamabad & Capital'];

  const filteredCities = PAKISTAN_CITIES_DIRECTORY.filter(c => {
    const matchesProvince = selectedProvince === 'All' || c.province === selectedProvince;
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.province.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.popularStyles.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          c.seoKeywords.some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesProvince && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#172033] py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* HERO BANNER */}
        <div className="rounded-3xl bg-gradient-to-br from-[#073B28] via-[#075B3A] to-[#0A6B44] text-white p-6 sm:p-10 shadow-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="max-w-3xl space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-emerald-200 text-xs font-bold">
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span>DARZZY TAILOR NETWORK ACROSS 44+ PAKISTAN CITIES</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Bespoke Tailors &amp; Sartorial Culture by City
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
              Discover verified master tailors (darzi / darzee), regional clothing traditions, and local stitching rates across Punjab, Sindh, KPK, Balochistan &amp; Islamabad.
            </p>

            {/* City Search Input */}
            <div className="pt-2 max-w-xl">
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search by city name (e.g. Lahore, Karachi, Peshawar, Multan, Quetta, Islamabad)..."
                  className="w-full pl-12 pr-4 py-3.5 bg-white text-slate-900 placeholder-slate-400 rounded-2xl text-sm font-semibold shadow-lg focus:outline-hidden focus:ring-2 focus:ring-amber-300"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 px-2 py-1 bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Stats Counter */}
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-emerald-100">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-amber-300" /> 44+ Cities Covered</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-amber-300" /> 12,000+ Verified Tailors</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-amber-300" /> All 4 Provinces + Capital</span>
            </div>
          </div>
        </div>

        {/* PROVINCE FILTER TABS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {provinces.map(prov => (
            <button
              key={prov}
              type="button"
              onClick={() => setSelectedProvince(prov)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedProvince === prov
                  ? 'bg-[#075B3A] text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {prov} {prov === 'All' ? `(${PAKISTAN_CITIES_DIRECTORY.length})` : `(${PAKISTAN_CITIES_DIRECTORY.filter(c => c.province === prov).length})`}
            </button>
          ))}
        </div>

        {/* CITIES GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCities.map(city => (
            <div
              key={city.id}
              onClick={() => setSelectedCity(city)}
              className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs hover:shadow-md hover:border-[#075B3A]/40 transition flex flex-col justify-between cursor-pointer space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {city.province}
                    </span>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      {city.name}
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-[#075B3A] bg-[#EAF5EF] border border-[#A7E2BE] px-2.5 py-1 rounded-full shrink-0">
                    {city.registeredShops} Registered
                  </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {city.cultureDescription}
                </p>

                {/* Popular Styles Chips */}
                <div className="space-y-1 pt-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Popular Garments:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {city.popularStyles.slice(0, 3).map(style => (
                      <span key={style} className="text-[11px] font-semibold bg-slate-50 border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                        {style}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">{city.tailorCount}+ Tailor Workshops</span>
                <span className="font-bold text-[#075B3A] flex items-center gap-1 hover:underline">
                  View Details <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* CITY DETAIL MODAL */}
        {selectedCity && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[calc(100vh-2rem)] flex flex-col">
              
              {/* Header */}
              <div className="px-6 py-5 bg-gradient-to-r from-[#073B28] to-[#075B3A] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                    <Building2 className="w-5 h-5 text-emerald-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Tailoring in {selectedCity.name}
                    </h3>
                    <p className="text-xs text-emerald-100/80">{selectedCity.province} Region • {selectedCity.registeredShops} Verified Workshops</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCity(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-800">
                
                {/* Cultural Heritage Section */}
                <div className="space-y-2">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#075B3A]" />
                    <span>Regional Tailoring Culture &amp; Heritage</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-[#F1F8F4] p-4 rounded-2xl border border-[#A7E2BE]">
                    {selectedCity.cultureDescription}
                  </p>
                </div>

                {/* Popular Styles & Fabrics */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                      <Scissors className="w-4 h-4 text-[#075B3A]" /> Popular Garments &amp; Cuts
                    </span>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {selectedCity.popularStyles.map(s => (
                        <li key={s} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#075B3A] shrink-0" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                      <Ruler className="w-4 h-4 text-[#075B3A]" /> Favorite Fabric Types
                    </span>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {selectedCity.fabricPreferences.map(f => (
                        <li key={f} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#075B3A] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Top Hubs & Bazaars */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                    <Store className="w-4 h-4 text-[#075B3A]" /> Top Tailoring Hubs &amp; Markets in {selectedCity.name}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {selectedCity.popularAreas.map(area => (
                      <span key={area} className="text-xs font-medium bg-white border border-slate-200 px-3 py-1 rounded-lg shadow-2xs">
                        📍 {area}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Local SEO Queries */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Top Google Searches for {selectedCity.name}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCity.seoKeywords.map(kw => (
                      <span key={kw} className="text-[11px] font-mono text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded">
                        🔍 "{kw}"
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const cityName = selectedCity.name;
                      setSelectedCity(null);
                      if (onSelectCityFilter) {
                        onSelectCityFilter(cityName);
                      }
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-[#075B3A]" />
                    <span>Find Tailors in {selectedCity.name}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCity(null);
                      onLoginClick();
                    }}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Register Your Shop in {selectedCity.name}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};
