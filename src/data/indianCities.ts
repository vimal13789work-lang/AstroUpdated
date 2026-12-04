export type CityRegion = 'india' | 'global';

export interface CityLocation {
  id: string;
  nameHi: string;
  stateHi: string;
  lat: number;
  lon: number;
  tzOffset: number; // hours from UTC, e.g., 5.5 for IST
  nameEn?: string;
  region?: CityRegion;
}

export const INDIAN_CITIES: CityLocation[] = [
  // Core 28 Indian Cities (preserving original IDs for 100% compatibility)
  { id: 'delhi', nameHi: 'नई दिल्ली', nameEn: 'New Delhi', stateHi: 'दिल्ली', lat: 28.6139, lon: 77.2090, tzOffset: 5.5, region: 'india' },
  { id: 'varanasi', nameHi: 'वाराणसी (काशी)', nameEn: 'Varanasi Kashi Banaras', stateHi: 'उत्तर प्रदेश', lat: 25.3176, lon: 82.9739, tzOffset: 5.5, region: 'india' },
  { id: 'ujjain', nameHi: 'उज्जैन', nameEn: 'Ujjain Mahakal', stateHi: 'मध्य प्रदेश', lat: 23.1765, lon: 75.7885, tzOffset: 5.5, region: 'india' },
  { id: 'mumbai', nameHi: 'मुंबई', nameEn: 'Mumbai Bombay', stateHi: 'महाराष्ट्र', lat: 19.0760, lon: 72.8777, tzOffset: 5.5, region: 'india' },
  { id: 'jaipur', nameHi: 'जयपुर', nameEn: 'Jaipur', stateHi: 'राजस्थान', lat: 26.9124, lon: 75.7873, tzOffset: 5.5, region: 'india' },
  { id: 'ayodhya', nameHi: 'अयोध्या', nameEn: 'Ayodhya', stateHi: 'उत्तर प्रदेश', lat: 26.7922, lon: 82.1998, tzOffset: 5.5, region: 'india' },
  { id: 'prayagraj', nameHi: 'प्रयागराज', nameEn: 'Prayagraj Allahabad', stateHi: 'उत्तर प्रदेश', lat: 25.4358, lon: 81.8463, tzOffset: 5.5, region: 'india' },
  { id: 'haridwar', nameHi: 'हरिद्वार', nameEn: 'Haridwar', stateHi: 'उत्तराखंड', lat: 29.9457, lon: 78.1642, tzOffset: 5.5, region: 'india' },
  { id: 'lucknow', nameHi: 'लखनऊ', nameEn: 'Lucknow', stateHi: 'उत्तर प्रदेश', lat: 26.8467, lon: 80.9462, tzOffset: 5.5, region: 'india' },
  { id: 'kolkata', nameHi: 'कोलकाता', nameEn: 'Kolkata Calcutta', stateHi: 'पश्चिम बंगाल', lat: 22.5726, lon: 88.3639, tzOffset: 5.5, region: 'india' },
  { id: 'bengaluru', nameHi: 'बेंगलुरु', nameEn: 'Bengaluru Bangalore', stateHi: 'कर्नाटक', lat: 12.9716, lon: 77.5946, tzOffset: 5.5, region: 'india' },
  { id: 'chennai', nameHi: 'चेन्नई', nameEn: 'Chennai Madras', stateHi: 'तमिलनाडु', lat: 13.0827, lon: 80.2707, tzOffset: 5.5, region: 'india' },
  { id: 'hyderabad', nameHi: 'हैदराबाद', nameEn: 'Hyderabad', stateHi: 'तेलंगाना', lat: 17.3850, lon: 78.4867, tzOffset: 5.5, region: 'india' },
  { id: 'ahmedabad', nameHi: 'अहमदाबाद', nameEn: 'Ahmedabad', stateHi: 'गुजरात', lat: 23.0225, lon: 72.5714, tzOffset: 5.5, region: 'india' },
  { id: 'pune', nameHi: 'पुणे', nameEn: 'Pune Poona', stateHi: 'महाराष्ट्र', lat: 18.5204, lon: 73.8567, tzOffset: 5.5, region: 'india' },
  { id: 'patna', nameHi: 'पटना', nameEn: 'Patna', stateHi: 'बिहार', lat: 25.5941, lon: 85.1376, tzOffset: 5.5, region: 'india' },
  { id: 'bhopal', nameHi: 'भोपाल', nameEn: 'Bhopal', stateHi: 'मध्य प्रदेश', lat: 23.2599, lon: 77.4126, tzOffset: 5.5, region: 'india' },
  { id: 'indore', nameHi: 'इंदौर', nameEn: 'Indore', stateHi: 'मध्य प्रदेश', lat: 22.7196, lon: 75.8577, tzOffset: 5.5, region: 'india' },
  { id: 'chandigarh', nameHi: 'चंडीगढ़', nameEn: 'Chandigarh', stateHi: 'चंडीगढ़', lat: 30.7333, lon: 76.7794, tzOffset: 5.5, region: 'india' },
  { id: 'amritsar', nameHi: 'अमृतसर', nameEn: 'Amritsar', stateHi: 'पंजाब', lat: 31.6340, lon: 74.8723, tzOffset: 5.5, region: 'india' },
  { id: 'mathura', nameHi: 'मथुरा', nameEn: 'Mathura', stateHi: 'उत्तर प्रदेश', lat: 27.4924, lon: 77.6737, tzOffset: 5.5, region: 'india' },
  { id: 'puri', nameHi: 'पुरी', nameEn: 'Puri Jagannath', stateHi: 'ओडिशा', lat: 19.8135, lon: 85.8312, tzOffset: 5.5, region: 'india' },
  { id: 'tirupati', nameHi: 'तिरुपति', nameEn: 'Tirupati Balaji', stateHi: 'आंध्र प्रदेश', lat: 13.6288, lon: 79.4192, tzOffset: 5.5, region: 'india' },
  { id: 'guwahati', nameHi: 'गुवाहाटी', nameEn: 'Guwahati Kamakhya', stateHi: 'असम', lat: 26.1445, lon: 91.7362, tzOffset: 5.5, region: 'india' },
  { id: 'dehradun', nameHi: 'देहरादून', nameEn: 'Dehradun', stateHi: 'उत्तराखंड', lat: 30.3165, lon: 78.0322, tzOffset: 5.5, region: 'india' },
  { id: 'ranchi', nameHi: 'राँची', nameEn: 'Ranchi', stateHi: 'झारखंड', lat: 23.3441, lon: 85.3096, tzOffset: 5.5, region: 'india' },
  { id: 'srinagar', nameHi: 'श्रीनगर', nameEn: 'Srinagar', stateHi: 'जम्मू-कश्मीर', lat: 34.0837, lon: 74.7973, tzOffset: 5.5, region: 'india' },
  { id: 'nagpur', nameHi: 'नागपुर', nameEn: 'Nagpur', stateHi: 'महाराष्ट्र', lat: 21.1458, lon: 79.0882, tzOffset: 5.5, region: 'india' },

  // Expanded Pan-India Cities & Sacred Pilgrimage Centers
  { id: 'agra', nameHi: 'आगरा', nameEn: 'Agra', stateHi: 'उत्तर प्रदेश', lat: 27.1767, lon: 78.0081, tzOffset: 5.5, region: 'india' },
  { id: 'vrindavan', nameHi: 'वृंदावन', nameEn: 'Vrindavan', stateHi: 'उत्तर प्रदेश', lat: 27.5806, lon: 77.7006, tzOffset: 5.5, region: 'india' },
  { id: 'kanpur', nameHi: 'कानपुर', nameEn: 'Kanpur', stateHi: 'उत्तर प्रदेश', lat: 26.4499, lon: 80.3319, tzOffset: 5.5, region: 'india' },
  { id: 'noida', nameHi: 'नोएडा', nameEn: 'Noida', stateHi: 'उत्तर प्रदेश', lat: 28.5355, lon: 77.3910, tzOffset: 5.5, region: 'india' },
  { id: 'ghaziabad', nameHi: 'गाज़ियाबाद', nameEn: 'Ghaziabad', stateHi: 'उत्तर प्रदेश', lat: 28.6692, lon: 77.4538, tzOffset: 5.5, region: 'india' },
  { id: 'meerut', nameHi: 'मेरठ', nameEn: 'Meerut', stateHi: 'उत्तर प्रदेश', lat: 28.9845, lon: 77.7064, tzOffset: 5.5, region: 'india' },
  { id: 'gorakhpur', nameHi: 'गोरखपुर', nameEn: 'Gorakhpur', stateHi: 'उत्तर प्रदेश', lat: 26.7606, lon: 83.3732, tzOffset: 5.5, region: 'india' },
  { id: 'bareilly', nameHi: 'बरेली', nameEn: 'Bareilly', stateHi: 'उत्तर प्रदेश', lat: 28.3670, lon: 79.4304, tzOffset: 5.5, region: 'india' },
  { id: 'aligarh', nameHi: 'अलीगढ़', nameEn: 'Aligarh', stateHi: 'उत्तर प्रदेश', lat: 27.8974, lon: 78.0880, tzOffset: 5.5, region: 'india' },
  { id: 'gurugram', nameHi: 'गुरुग्राम', nameEn: 'Gurugram Gurgaon', stateHi: 'हरियाणा', lat: 28.4595, lon: 77.0266, tzOffset: 5.5, region: 'india' },
  { id: 'faridabad', nameHi: 'फरीदाबाद', nameEn: 'Faridabad', stateHi: 'हरियाणा', lat: 28.4089, lon: 77.3178, tzOffset: 5.5, region: 'india' },
  { id: 'kurukshetra', nameHi: 'कुरुक्षेत्र', nameEn: 'Kurukshetra', stateHi: 'हरियाणा', lat: 29.9695, lon: 76.8783, tzOffset: 5.5, region: 'india' },
  { id: 'rishikesh', nameHi: 'ऋषिकेश', nameEn: 'Rishikesh', stateHi: 'उत्तराखंड', lat: 30.0869, lon: 78.2676, tzOffset: 5.5, region: 'india' },
  { id: 'kedarnath', nameHi: 'केदारनाथ', nameEn: 'Kedarnath', stateHi: 'उत्तराखंड', lat: 30.7346, lon: 79.0669, tzOffset: 5.5, region: 'india' },
  { id: 'shimla', nameHi: 'शिमला', nameEn: 'Shimla', stateHi: 'हिमाचल प्रदेश', lat: 31.1048, lon: 77.1734, tzOffset: 5.5, region: 'india' },
  { id: 'jammu', nameHi: 'जम्मू', nameEn: 'Jammu Vaishno Devi', stateHi: 'जम्मू-कश्मीर', lat: 32.7266, lon: 74.8570, tzOffset: 5.5, region: 'india' },
  { id: 'leh', nameHi: 'लेह', nameEn: 'Leh Ladakh', stateHi: 'लद्दाख', lat: 34.1526, lon: 77.5771, tzOffset: 5.5, region: 'india' },
  { id: 'ludhiana', nameHi: 'लुधियाना', nameEn: 'Ludhiana', stateHi: 'पंजाब', lat: 30.9010, lon: 75.8573, tzOffset: 5.5, region: 'india' },
  { id: 'jalandhar', nameHi: 'जालंधर', nameEn: 'Jalandhar', stateHi: 'पंजाब', lat: 31.3260, lon: 75.5762, tzOffset: 5.5, region: 'india' },
  { id: 'patiala', nameHi: 'पटियाला', nameEn: 'Patiala', stateHi: 'पंजाब', lat: 30.3398, lon: 76.3869, tzOffset: 5.5, region: 'india' },
  { id: 'jodhpur', nameHi: 'जोधपुर', nameEn: 'Jodhpur', stateHi: 'राजस्थान', lat: 26.2389, lon: 73.0243, tzOffset: 5.5, region: 'india' },
  { id: 'udaipur', nameHi: 'उदयपुर', nameEn: 'Udaipur', stateHi: 'राजस्थान', lat: 24.5854, lon: 73.7125, tzOffset: 5.5, region: 'india' },
  { id: 'kota', nameHi: 'कोटा', nameEn: 'Kota', stateHi: 'राजस्थान', lat: 25.2138, lon: 75.8648, tzOffset: 5.5, region: 'india' },
  { id: 'ajmer', nameHi: 'अजमेर (पुष्कर)', nameEn: 'Ajmer Pushkar', stateHi: 'राजस्थान', lat: 26.4499, lon: 74.6399, tzOffset: 5.5, region: 'india' },
  { id: 'bikaner', nameHi: 'बीकानेर', nameEn: 'Bikaner', stateHi: 'राजस्थान', lat: 28.0229, lon: 73.3119, tzOffset: 5.5, region: 'india' },
  { id: 'surat', nameHi: 'सूरत', nameEn: 'Surat', stateHi: 'गुजरात', lat: 21.1702, lon: 72.8311, tzOffset: 5.5, region: 'india' },
  { id: 'vadodara', nameHi: 'वडोदरा', nameEn: 'Vadodara Baroda', stateHi: 'गुजरात', lat: 22.3072, lon: 73.1812, tzOffset: 5.5, region: 'india' },
  { id: 'rajkot', nameHi: 'राजकोट', nameEn: 'Rajkot', stateHi: 'गुजरात', lat: 22.3039, lon: 70.8022, tzOffset: 5.5, region: 'india' },
  { id: 'gandhinagar', nameHi: 'गांधीनगर', nameEn: 'Gandhinagar', stateHi: 'गुजरात', lat: 23.2156, lon: 72.6369, tzOffset: 5.5, region: 'india' },
  { id: 'dwarka', nameHi: 'द्वारका', nameEn: 'Dwarka', stateHi: 'गुजरात', lat: 22.2442, lon: 68.9685, tzOffset: 5.5, region: 'india' },
  { id: 'somnath', nameHi: 'सोमनाथ', nameEn: 'Somnath', stateHi: 'गुजरात', lat: 20.8880, lon: 70.4012, tzOffset: 5.5, region: 'india' },
  { id: 'nashik', nameHi: 'नासिक', nameEn: 'Nashik Trimbakeshwar', stateHi: 'महाराष्ट्र', lat: 19.9975, lon: 73.7898, tzOffset: 5.5, region: 'india' },
  { id: 'shirdi', nameHi: 'शिरडी', nameEn: 'Shirdi', stateHi: 'महाराष्ट्र', lat: 19.7645, lon: 74.4762, tzOffset: 5.5, region: 'india' },
  { id: 'thane', nameHi: 'ठाणे', nameEn: 'Thane', stateHi: 'महाराष्ट्र', lat: 19.2183, lon: 72.9781, tzOffset: 5.5, region: 'india' },
  { id: 'aurangabad', nameHi: 'छत्रपति संभाजीनगर', nameEn: 'Aurangabad Chhatrapati Sambhajinagar', stateHi: 'महाराष्ट्र', lat: 19.8762, lon: 75.3433, tzOffset: 5.5, region: 'india' },
  { id: 'kolhapur', nameHi: 'कोल्हापुर', nameEn: 'Kolhapur', stateHi: 'महाराष्ट्र', lat: 16.7050, lon: 74.2433, tzOffset: 5.5, region: 'india' },
  { id: 'panaji', nameHi: 'पणजी', nameEn: 'Panaji Goa', stateHi: 'गोवा', lat: 15.4909, lon: 73.8278, tzOffset: 5.5, region: 'india' },
  { id: 'gwalior', nameHi: 'ग्वालियर', nameEn: 'Gwalior', stateHi: 'मध्य प्रदेश', lat: 26.2183, lon: 78.1828, tzOffset: 5.5, region: 'india' },
  { id: 'jabalpur', nameHi: 'जबलपुर', nameEn: 'Jabalpur', stateHi: 'मध्य प्रदेश', lat: 23.1815, lon: 79.9864, tzOffset: 5.5, region: 'india' },
  { id: 'raipur', nameHi: 'रायपुर', nameEn: 'Raipur', stateHi: 'छत्तीसगढ़', lat: 21.2514, lon: 81.6296, tzOffset: 5.5, region: 'india' },
  { id: 'bilaspur', nameHi: 'बिलासपुर', nameEn: 'Bilaspur', stateHi: 'छत्तीसगढ़', lat: 22.0797, lon: 82.1409, tzOffset: 5.5, region: 'india' },
  { id: 'gaya', nameHi: 'गया', nameEn: 'Gaya Bodh Gaya', stateHi: 'बिहार', lat: 24.7914, lon: 85.0002, tzOffset: 5.5, region: 'india' },
  { id: 'jamshedpur', nameHi: 'जमशेदपुर', nameEn: 'Jamshedpur', stateHi: 'झारखंड', lat: 22.8046, lon: 86.2029, tzOffset: 5.5, region: 'india' },
  { id: 'dhanbad', nameHi: 'धनबाद', nameEn: 'Dhanbad', stateHi: 'झारखंड', lat: 23.7957, lon: 86.4304, tzOffset: 5.5, region: 'india' },
  { id: 'bhubaneswar', nameHi: 'भुवनेश्वर', nameEn: 'Bhubaneswar', stateHi: 'ओडिशा', lat: 20.2961, lon: 85.8245, tzOffset: 5.5, region: 'india' },
  { id: 'cuttack', nameHi: 'कटक', nameEn: 'Cuttack', stateHi: 'ओडिशा', lat: 20.4625, lon: 85.8830, tzOffset: 5.5, region: 'india' },
  { id: 'siliguri', nameHi: 'सिलीगुड़ी', nameEn: 'Siliguri', stateHi: 'पश्चिम बंगाल', lat: 26.7271, lon: 88.3953, tzOffset: 5.5, region: 'india' },
  { id: 'gangtok', nameHi: 'गंगटोक', nameEn: 'Gangtok', stateHi: 'सिक्किम', lat: 27.3389, lon: 88.6065, tzOffset: 5.5, region: 'india' },
  { id: 'shillong', nameHi: 'शिलांग', nameEn: 'Shillong', stateHi: 'मेघालय', lat: 25.5788, lon: 91.8933, tzOffset: 5.5, region: 'india' },
  { id: 'imphal', nameHi: 'इम्फाल', nameEn: 'Imphal', stateHi: 'मणिपुर', lat: 24.8170, lon: 93.9368, tzOffset: 5.5, region: 'india' },
  { id: 'visakhapatnam', nameHi: 'विशाखापत्तनम', nameEn: 'Visakhapatnam Vizag', stateHi: 'आंध्र प्रदेश', lat: 17.6868, lon: 83.2185, tzOffset: 5.5, region: 'india' },
  { id: 'vijayawada', nameHi: 'विजयवाड़ा', nameEn: 'Vijayawada', stateHi: 'आंध्र प्रदेश', lat: 16.5062, lon: 80.6480, tzOffset: 5.5, region: 'india' },
  { id: 'warangal', nameHi: 'वारंगल', nameEn: 'Warangal', stateHi: 'तेलंगाना', lat: 17.9689, lon: 79.5941, tzOffset: 5.5, region: 'india' },
  { id: 'mysuru', nameHi: 'मैसूरु', nameEn: 'Mysuru Mysore', stateHi: 'कर्नाटक', lat: 12.2958, lon: 76.6394, tzOffset: 5.5, region: 'india' },
  { id: 'mangaluru', nameHi: 'मंगलुरु', nameEn: 'Mangaluru Mangalore', stateHi: 'कर्नाटक', lat: 12.9141, lon: 74.8560, tzOffset: 5.5, region: 'india' },
  { id: 'udupi', nameHi: 'उडुपी', nameEn: 'Udupi', stateHi: 'कर्नाटक', lat: 13.3409, lon: 74.7421, tzOffset: 5.5, region: 'india' },
  { id: 'kochi', nameHi: 'कोच्चि', nameEn: 'Kochi Cochin Ernakulam', stateHi: 'केरल', lat: 9.9312, lon: 76.2673, tzOffset: 5.5, region: 'india' },
  { id: 'thiruvananthapuram', nameHi: 'तिरुवनंतपुरम', nameEn: 'Thiruvananthapuram Trivandrum', stateHi: 'केरल', lat: 8.5241, lon: 76.9366, tzOffset: 5.5, region: 'india' },
  { id: 'coimbatore', nameHi: 'कोयंबटूर', nameEn: 'Coimbatore', stateHi: 'तमिलनाडु', lat: 11.0168, lon: 76.9558, tzOffset: 5.5, region: 'india' },
  { id: 'madurai', nameHi: 'मदुरै', nameEn: 'Madurai Meenakshi', stateHi: 'तमिलनाडु', lat: 9.9252, lon: 78.1198, tzOffset: 5.5, region: 'india' },
  { id: 'rameshwaram', nameHi: 'रामेश्वरम', nameEn: 'Rameshwaram Rameswaram', stateHi: 'तमिलनाडु', lat: 9.2876, lon: 79.3129, tzOffset: 5.5, region: 'india' },
  { id: 'kanyakumari', nameHi: 'कन्याकुमारी', nameEn: 'Kanyakumari', stateHi: 'तमिलनाडु', lat: 8.0883, lon: 77.5385, tzOffset: 5.5, region: 'india' },
  { id: 'puducherry', nameHi: 'पुदुच्चेरी', nameEn: 'Puducherry Pondicherry', stateHi: 'पुदुच्चेरी', lat: 11.9416, lon: 79.8083, tzOffset: 5.5, region: 'india' },

  // Global / NRI Cities with Accurate Standard Timezone Offsets
  { id: 'kathmandu', nameHi: 'काठमांडू', nameEn: 'Kathmandu Nepal', stateHi: 'नेपाल (UTC+5:45)', lat: 27.7172, lon: 85.3240, tzOffset: 5.75, region: 'global' },
  { id: 'colombo', nameHi: 'कोलंबो', nameEn: 'Colombo Sri Lanka', stateHi: 'श्रीलंका (UTC+5:30)', lat: 6.9271, lon: 79.8612, tzOffset: 5.5, region: 'global' },
  { id: 'dhaka', nameHi: 'ढाका', nameEn: 'Dhaka Bangladesh', stateHi: 'बांग्लादेश (UTC+6)', lat: 23.8103, lon: 90.4125, tzOffset: 6, region: 'global' },
  { id: 'dubai', nameHi: 'दुबई', nameEn: 'Dubai UAE', stateHi: 'संयुक्त अरब अमीरात (UTC+4)', lat: 25.2048, lon: 55.2708, tzOffset: 4, region: 'global' },
  { id: 'abudhabi', nameHi: 'अबू धाबी', nameEn: 'Abu Dhabi UAE', stateHi: 'संयुक्त अरब अमीरात (UTC+4)', lat: 24.4539, lon: 54.3773, tzOffset: 4, region: 'global' },
  { id: 'doha', nameHi: 'दोहा', nameEn: 'Doha Qatar', stateHi: 'क़तर (UTC+3)', lat: 25.2854, lon: 51.5310, tzOffset: 3, region: 'global' },
  { id: 'singapore', nameHi: 'सिंगापुर', nameEn: 'Singapore', stateHi: 'सिंगापुर (UTC+8)', lat: 1.3521, lon: 103.8198, tzOffset: 8, region: 'global' },
  { id: 'kualalumpur', nameHi: 'कुआलालंपुर', nameEn: 'Kuala Lumpur Malaysia', stateHi: 'मलेशिया (UTC+8)', lat: 3.1390, lon: 101.6869, tzOffset: 8, region: 'global' },
  { id: 'bangkok', nameHi: 'बैंकॉक', nameEn: 'Bangkok Thailand', stateHi: 'थाईलैंड (UTC+7)', lat: 13.7563, lon: 100.5018, tzOffset: 7, region: 'global' },
  { id: 'tokyo', nameHi: 'टोक्यो', nameEn: 'Tokyo Japan', stateHi: 'जापान (UTC+9)', lat: 35.6762, lon: 139.6503, tzOffset: 9, region: 'global' },
  { id: 'sydney', nameHi: 'सिडनी', nameEn: 'Sydney Australia', stateHi: 'ऑस्ट्रेलिया (UTC+10)', lat: -33.8688, lon: 151.2093, tzOffset: 10, region: 'global' },
  { id: 'melbourne', nameHi: 'मेलबर्न', nameEn: 'Melbourne Australia', stateHi: 'ऑस्ट्रेलिया (UTC+10)', lat: -37.8136, lon: 144.9631, tzOffset: 10, region: 'global' },
  { id: 'auckland', nameHi: 'ऑकलैंड', nameEn: 'Auckland New Zealand', stateHi: 'न्यूज़ीलैंड (UTC+12)', lat: -36.8485, lon: 174.7633, tzOffset: 12, region: 'global' },
  { id: 'london', nameHi: 'लंदन', nameEn: 'London UK United Kingdom', stateHi: 'यूनाइटेड किंगडम (UTC+0)', lat: 51.5072, lon: -0.1276, tzOffset: 0, region: 'global' },
  { id: 'frankfurt', nameHi: 'फ्रैंकफर्ट', nameEn: 'Frankfurt Germany', stateHi: 'जर्मनी (UTC+1)', lat: 50.1109, lon: 8.6821, tzOffset: 1, region: 'global' },
  { id: 'paris', nameHi: 'पेरिस', nameEn: 'Paris France', stateHi: 'फ़्रांस (UTC+1)', lat: 48.8566, lon: 2.3522, tzOffset: 1, region: 'global' },
  { id: 'amsterdam', nameHi: 'एम्स्टर्डम', nameEn: 'Amsterdam Netherlands', stateHi: 'नीदरलैंड्स (UTC+1)', lat: 52.3676, lon: 4.9041, tzOffset: 1, region: 'global' },
  { id: 'newyork', nameHi: 'न्यूयॉर्क', nameEn: 'New York USA NYC', stateHi: 'अमेरिका (UTC-5)', lat: 40.7128, lon: -74.0060, tzOffset: -5, region: 'global' },
  { id: 'newjersey', nameHi: 'न्यू जर्सी (एडिसन)', nameEn: 'New Jersey Edison USA', stateHi: 'अमेरिका (UTC-5)', lat: 40.5187, lon: -74.4121, tzOffset: -5, region: 'global' },
  { id: 'chicago', nameHi: 'शिकागो', nameEn: 'Chicago USA', stateHi: 'अमेरिका (UTC-6)', lat: 41.8781, lon: -87.6298, tzOffset: -6, region: 'global' },
  { id: 'dallas', nameHi: 'डलास', nameEn: 'Dallas Texas USA', stateHi: 'अमेरिका (UTC-6)', lat: 32.7767, lon: -96.7970, tzOffset: -6, region: 'global' },
  { id: 'sanfrancisco', nameHi: 'सैन फ्रांसिस्को', nameEn: 'San Francisco Bay Area California USA', stateHi: 'अमेरिका (UTC-8)', lat: 37.7749, lon: -122.4194, tzOffset: -8, region: 'global' },
  { id: 'seattle', nameHi: 'सिएटल', nameEn: 'Seattle USA', stateHi: 'अमेरिका (UTC-8)', lat: 47.6062, lon: -122.3321, tzOffset: -8, region: 'global' },
  { id: 'toronto', nameHi: 'टोरंटो', nameEn: 'Toronto Brampton Canada', stateHi: 'कनाडा (UTC-5)', lat: 43.6532, lon: -79.3832, tzOffset: -5, region: 'global' },
  { id: 'vancouver', nameHi: 'वैंकूवर', nameEn: 'Vancouver Canada', stateHi: 'कनाडा (UTC-8)', lat: 49.2827, lon: -123.1207, tzOffset: -8, region: 'global' },
  { id: 'portlouis', nameHi: 'पोर्ट लुइस', nameEn: 'Port Louis Mauritius', stateHi: 'मॉरीशस (UTC+4)', lat: -20.1609, lon: 57.5012, tzOffset: 4, region: 'global' },
  { id: 'nairobi', nameHi: 'नैरोबी', nameEn: 'Nairobi Kenya', stateHi: 'केन्या (UTC+3)', lat: -1.2921, lon: 36.8219, tzOffset: 3, region: 'global' },
  { id: 'suva', nameHi: 'सुवा', nameEn: 'Suva Fiji', stateHi: 'फ़िजी (UTC+12)', lat: -18.1416, lon: 178.4419, tzOffset: 12, region: 'global' },
];

export const DEFAULT_CITY: CityLocation = INDIAN_CITIES[0]; // नई दिल्ली

export function matchesCityQuery(city: CityLocation, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  return (
    city.nameHi.toLowerCase().includes(q) ||
    city.stateHi.toLowerCase().includes(q) ||
    city.id.toLowerCase().includes(q) ||
    Boolean(city.nameEn && city.nameEn.toLowerCase().includes(q))
  );
}
