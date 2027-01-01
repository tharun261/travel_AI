"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Language = "en" | "hi" | "ta";

const LANGUAGE_STORAGE_KEY = "travelmate.language";

const catalogs: Record<Language, Record<string, string>> = {
  en: {},
  hi: {
    Home: "होम",
    "My Trips": "मेरी यात्राएँ",
    "AI Assistant": "AI सहायक",
    Account: "खाता",
    Help: "सहायता",
    "Sign in": "साइन इन",
    "Sign out": "साइन आउट",
    "Main navigation": "मुख्य नेविगेशन",
    "Mobile navigation": "मोबाइल नेविगेशन",
    "Open menu": "मेनू खोलें",
    "Close menu": "मेनू बंद करें",
    "Unable to verify sign-in": "साइन-इन सत्यापित नहीं हो सका",
    "Try again": "फिर कोशिश करें",
    "Checking your sign-in…": "आपका साइन-इन जाँचा जा रहा है…",
    "Create your account": "अपना खाता बनाएँ",
    "Welcome back": "वापसी पर स्वागत है",
    "Sign in or create an account": "साइन इन करें या खाता बनाएँ",
    "Plan trips that feel like you.": "ऐसी यात्राएँ बनाएँ जो आपकी पसंद की हों।",
    "Your name": "आपका नाम",
    "Your city or place": "आपका शहर या स्थान",
    "Date of birth": "जन्म तिथि",
    Age: "उम्र",
    Gender: "लिंग",
    Woman: "महिला",
    Man: "पुरुष",
    "Non-binary": "नॉन-बाइनरी",
    "Prefer not to say": "बताना पसंद नहीं",
    "Email or mobile number": "ईमेल या मोबाइल नंबर",
    Password: "पासवर्ड",
    "At least 8 characters": "कम से कम 8 अक्षर",
    "Create account": "खाता बनाएँ",
    "Continue to TravelMate": "TravelMate पर जारी रखें",
    "Already have an account?": "क्या आपका खाता पहले से है?",
    "New to TravelMate?": "TravelMate पर नए हैं?",
    "Create one": "खाता बनाएँ",
    "Sign in instead": "इसके बजाय साइन इन करें",
    "I agree to use my profile details to personalize my trips.":
      "मैं अपनी यात्रा को व्यक्तिगत बनाने के लिए प्रोफ़ाइल विवरण उपयोग करने पर सहमत हूँ।",
    "Your password is protected with secure hashing. Your date of birth is used to calculate your age.":
      "आपका पासवर्ड सुरक्षित तरीके से हैश किया जाता है। आपकी उम्र की गणना जन्म तिथि से की जाती है।",
    "Your profile is stored securely with your TravelMate account.":
      "आपकी प्रोफ़ाइल आपके TravelMate खाते के साथ सुरक्षित रूप से रखी जाती है।",
    "Email/phone or password is incorrect.":
      "ईमेल/फोन या पासवर्ड सही नहीं है।",
    "An account already exists for this email or phone.":
      "इस ईमेल या फोन के लिए खाता पहले से मौजूद है।",
    "Enter a valid email address or mobile number.":
      "मान्य ईमेल पता या मोबाइल नंबर दर्ज करें।",
    "Account created. Welcome to TravelMate!":
      "खाता बन गया। TravelMate में आपका स्वागत है!",
    "Signed in successfully.": "सफलतापूर्वक साइन इन हुआ।",
    "Welcome, traveler": "स्वागत है, यात्री",
    "YOUR TRAVELMATE ACCOUNT": "आपका TRAVELMATE खाता",
    "Your travel profile": "आपकी यात्रा प्रोफ़ाइल",
    "Trips planned": "योजनाबद्ध यात्राएँ",
    Destinations: "गंतव्य",
    "Itinerary days": "यात्रा कार्यक्रम के दिन",
    "Make it yours": "इसे अपनी पसंद का बनाएँ",
    "Choose how TravelMate feels on your next visit.":
      "अगली बार TravelMate को अपनी पसंद के अनुसार चुनें।",
    Language: "भाषा",
    "Current:": "वर्तमान:",
    "My details": "मेरी जानकारी",
    "Bookings & itineraries": "बुकिंग और यात्रा कार्यक्रम",
    "Personal information": "व्यक्तिगत जानकारी",
    "Your profile details": "आपकी प्रोफ़ाइल जानकारी",
    "Help & support": "सहायता और समर्थन",
    "Get help with planning and using TravelMate.":
      "योजना बनाने और TravelMate इस्तेमाल करने में सहायता पाएँ।",
    "Open help center": "सहायता केंद्र खोलें",
    "Ask the travel assistant": "यात्रा सहायक से पूछें",
    "Profile saved to your TravelMate account.":
      "प्रोफ़ाइल आपके TravelMate खाते में सहेजी गई।",
    "Your saved trip summary could not be loaded from this browser.":
      "इस ब्राउज़र से आपकी सहेजी हुई यात्राओं का सार नहीं मिल सका।",
    "Your saved trips are ready whenever you want to revisit the details or pick up planning.":
      "जब भी आप विवरण देखने या योजना जारी रखने चाहें, आपकी सहेजी यात्राएँ तैयार हैं।",
    "Plan another trip": "एक और यात्रा की योजना बनाएँ",
    "Your next trip starts here": "आपकी अगली यात्रा यहाँ से शुरू होती है",
    "Generate a personalized plan and it will be saved here on this device.":
      "व्यक्तिगत योजना बनाएँ; यह इस डिवाइस पर सहेजी जाएगी।",
    "Start planning": "योजना शुरू करें",
    "YOUR TRAVEL NOTES": "आपके यात्रा नोट्स",
    "Explore this destination": "इस गंतव्य को देखें",
    "Driving route, restaurants & nearby hotels":
      "ड्राइविंग मार्ग, रेस्तराँ और पास के होटल",
    "Could not load nearby places.": "पास की जगहें लोड नहीं हो सकीं।",
    "Could not load the driving route.": "ड्राइविंग मार्ग लोड नहीं हो सका।",
    "Address unavailable": "पता उपलब्ध नहीं",
    "Rating unavailable": "रेटिंग उपलब्ध नहीं",
    "Remove": "हटाएँ",
    "Remove this trip": "यह यात्रा हटाएँ",
    "Plan a trip": "यात्रा की योजना बनाएँ",
    "Where are you going?": "आप कहाँ जा रहे हैं?",
    "Share where you’re starting, who’s coming, and what you love. We’ll turn it into a thoughtful day-by-day travel plan.":
      "बताएँ कि आप कहाँ से शुरू कर रहे हैं, कौन साथ है और आपको क्या पसंद है। हम दिन-प्रतिदिन की यात्रा योजना बनाएँगे।",
    "Made around your pace and interests": "आपकी गति और रुचियों के अनुसार",
    "Where to next?": "अब कहाँ चलें?",
    "Your trip, your way. We’ll figure out the rest.":
      "आपकी यात्रा, आपका तरीका। बाकी हम संभालेंगे।",
    FROM: "कहाँ से",
    TO: "कहाँ तक",
    DURATION: "अवधि",
    TRAVELERS: "यात्री",
    "TOTAL BUDGET": "कुल बजट",
    "Starting location": "शुरुआती स्थान",
    "Where do you want to go?": "आप कहाँ जाना चाहते हैं?",
    "Total budget in Indian rupees": "भारतीय रुपये में कुल बजट",
    "WHAT ARE YOU IN THE MOOD FOR?": "आपका मन किसका है?",
    Nature: "प्रकृति",
    Foodie: "खाना",
    Culture: "संस्कृति",
    Adventure: "रोमांच",
    Relaxation: "आराम",
    Nightlife: "रात का जीवन",
    "Choose a date": "तारीख चुनें",
    "Generate my itinerary": "मेरा यात्रा कार्यक्रम बनाएँ",
    "LET’S FIND YOUR NEXT PLACE": "आपकी अगली जगह खोजें",
    "Got a question? Just ask.": "कोई सवाल है? पूछिए।",
    "Ask about nearby stays, getting around, or making room for a slower day.":
      "ठहरने, आने-जाने या आराम से दिन बिताने के बारे में पूछें।",
    "Chat with the assistant": "सहायक से चैट करें",
    "When would you like to go?": "आप कब जाना चाहेंगे?",
    "Planning your trip…": "आपकी यात्रा की योजना बन रही है…",
    "Add both a starting point and a destination.":
      "शुरुआती स्थान और गंतव्य दोनों जोड़ें।",
    "Enter a budget greater than ₹0 to create your itinerary.":
      "यात्रा कार्यक्रम बनाने के लिए ₹0 से अधिक बजट दर्ज करें।",
    "Your plan was generated, but this browser couldn't save it to My Trips.":
      "योजना बन गई, लेकिन ब्राउज़र इसे मेरी यात्राओं में सहेज नहीं सका।",
    "Could not generate an itinerary. Please try again.":
      "यात्रा कार्यक्रम नहीं बन सका। फिर कोशिश करें।",
    "Take the scenic route": "खूबसूरत रास्ता चुनें",
    "Make room to wander": "घूमने के लिए समय रखें",
    "YOUR NEXT JOURNEY": "आपकी अगली यात्रा",
    "A LOCAL PLAN, WITH A LITTLE HELP": "थोड़ी मदद से स्थानीय योजना",
    "Your trip is taking shape": "आपकी यात्रा तैयार हो रही है",
    "YOUR ROUTE": "आपका मार्ग",
    "No specific interests selected": "कोई खास रुचि नहीं चुनी गई",
    "Qwen is arranging the days around your preferences. This can take a little while.":
      "Qwen आपकी पसंद के अनुसार दिनों की योजना बना रहा है। इसमें थोड़ा समय लग सकता है।",
    "Budget guidance": "बजट सुझाव",
    "Before you go": "जाने से पहले",
    "Done": "हो गया",
    "Keep exploring": "देखना जारी रखें",
    "Search any destination": "कोई भी गंतव्य खोजें",
    "Try Jaipur, India or Paris, France": "जयपुर, भारत या पेरिस, फ्रांस खोजें",
    "Enter a destination": "गंतव्य दर्ज करें",
    "Search places across India": "भारत में जगहें खोजें",
    "Try a place name: Amber Fort, Hampi, Konark Temple":
      "जगह का नाम खोजें: आमेर किला, हम्पी, कोणार्क मंदिर",
    "Tourist spots": "पर्यटन स्थल",
    Restaurants: "रेस्तराँ",
    Hotels: "होटल",
    Transport: "यातायात",
    "Rest stops": "विश्राम स्थल",
    "All nearby": "सभी पास की जगहें",
    "Nearby places": "पास की जगहें",
    "Local listing": "स्थानीय सूची",
    "Nearby place": "पास की जगह",
    "Nearby place result": "पास की जगह का परिणाम",
    "Choose a destination": "गंतव्य चुनें",
    "Choose a mood above": "ऊपर अपनी पसंद चुनें",
    "Search radius": "खोज का दायरा",
    "Recommendation search radius": "सुझाव खोज का दायरा",
    "Destination guide": "गंतव्य गाइड",
    "Live places": "वास्तविक जगहें",
    "Preview suggestions": "सुझाव पूर्वावलोकन",
    "Live results require backend": "लाइव परिणामों के लिए बैकएंड चाहिए",
    "Geoapify results": "Geoapify परिणाम",
    "Preview": "पूर्वावलोकन",
    "Distance unavailable": "दूरी उपलब्ध नहीं",
    "Price unavailable": "कीमत उपलब्ध नहीं",
    "Reviews unavailable": "समीक्षाएँ उपलब्ध नहीं",
    "Could not load places for this destination.":
      "इस गंतव्य की जगहें लोड नहीं हो सकीं।",
    "Ask about places nearby…": "पास की जगहों के बारे में पूछें…",
    "Enter a destination to start chatting": "चैट शुरू करने के लिए गंतव्य दर्ज करें",
    "Loading nearby places…": "पास की जगहें लोड हो रही हैं…",
    "Send message": "संदेश भेजें",
    "Qwen is replying…": "Qwen जवाब दे रहा है…",
    "Waiting for Ollama…": "Ollama का इंतज़ार है…",
    "Travel agency manager": "यात्रा सलाहकार",
    "Local Qwen assistant": "स्थानीय Qwen सहायक",
    "Trip chat": "यात्रा चैट",
    "Listed hours": "दर्ज समय",
    Call: "कॉल करें",
    Website: "वेबसाइट",
    "Google Maps": "Google Maps",
    "OpenStreetMap": "OpenStreetMap",
    Destination: "गंतव्य",
    "Trip origin": "यात्रा की शुरुआत",
    "Map location unavailable": "मानचित्र स्थान उपलब्ध नहीं",
    "Locating the map": "मानचित्र खोजा जा रहा है",
    "Attractions": "आकर्षण",
    "Parks": "पार्क",
    "Other places": "अन्य जगहें",
    "Tourist spot": "पर्यटन स्थल",
    "Restaurant": "रेस्तराँ",
    "Rest stop or transport": "विश्राम स्थल या यातायात",
    "Rest stop or service": "विश्राम स्थल या सेवा",
    "Hotel": "होटल",
    "Menu information": "मेनू जानकारी",
    "Menu preview": "मेनू पूर्वावलोकन",
    "Breadcrumb": "आपका स्थान",
    "Help center": "सहायता केंद्र",
    "Frequently asked questions": "अक्सर पूछे जाने वाले सवाल",
    "How do I save a trip?": "मैं यात्रा कैसे सहेजूँ?",
    "Generate an itinerary and it will appear in My Trips on this device.":
      "यात्रा कार्यक्रम बनाएँ; यह इस डिवाइस पर मेरी यात्राओं में दिखेगा।",
    "How do I change my language?": "मैं भाषा कैसे बदलूँ?",
    "Choose English, Hindi, or Tamil in your account. The interface updates immediately.":
      "अपने खाते में अंग्रेज़ी, हिंदी या तमिल चुनें। इंटरफ़ेस तुरंत बदल जाएगा।",
    "How do I get help planning?": "योजना बनाने में मदद कैसे मिलेगी?",
    "Open the AI Assistant and ask about places, routes, or travel ideas.":
      "AI सहायक खोलें और जगहों, रास्तों या यात्रा सुझावों के बारे में पूछें।",
    "Need more help?": "और सहायता चाहिए?",
    "Open the AI travel assistant": "AI यात्रा सहायक खोलें",
    "TravelMate AI home": "TravelMate AI होम",
    "YOUR NEXT CHAPTER STARTS HERE": "आपकी अगली कहानी यहीं से शुरू होती है",
    "Welcome,": "स्वागत है,",
    "years old": "वर्ष",
    "Calculated from date of birth": "जन्म तिथि से गणना",
    "Age calculated from date of birth": "जन्म तिथि से गणना की गई उम्र",
    "Email address or mobile with country code": "ईमेल या देश कोड सहित मोबाइल नंबर",
    "Enter your password": "अपना पासवर्ड दर्ज करें",
    "Please wait…": "कृपया प्रतीक्षा करें…",
    "Tell us a little about yourself to get started.":
      "शुरू करने के लिए अपने बारे में थोड़ी जानकारी दें।",
    "Sign in with your email or mobile number and password.":
      "ईमेल या मोबाइल नंबर और पासवर्ड से साइन इन करें।",
    "Keep your trip ideas together and pick up planning whenever inspiration finds you.":
      "अपने यात्रा विचार साथ रखें और प्रेरणा मिलने पर योजना जारी रखें।",
    "Thoughtful trips start with a little curiosity.":
      "एक छोटी जिज्ञासा से यादगार यात्राएँ शुरू होती हैं।",
    "Saved trip": "सहेजी गई यात्रा",
    "Saved trips": "सहेजी गई यात्राएँ",
    "on this device": "इस डिवाइस पर",
    "Some preferences could not be saved in this browser.":
      "इस ब्राउज़र में कुछ प्राथमिकताएँ सहेजी नहीं जा सकीं।",
    Name: "नाम",
    Place: "स्थान",
    "Get travel ideas and nearby recommendations.":
      "यात्रा सुझाव और पास की जगहों की सिफारिशें पाएँ।",
    "TRAVELMATE SUPPORT": "TRAVELMATE सहायता",
    "Back to account": "खाते पर वापस जाएँ",
    "Add your route, group size, budget, and interests. Qwen will shape them into a practical first-draft itinerary.":
      "अपना मार्ग, समूह, बजट और रुचियाँ जोड़ें। Qwen उनसे एक उपयोगी प्रारंभिक यात्रा योजना बनाएगा।",
    "Thoughtfully planned": "सोच-समझकर बनाई गई योजना",
    day: "दिन",
    days: "दिन",
    traveler: "यात्री",
    travelers: "यात्री",
    "Swap starting location and destination": "शुरुआती स्थान और गंतव्य बदलें",
    "Pick a start date for your trip.": "अपनी यात्रा की शुरुआत की तारीख चुनें।",
    "Made for the way you wander.": "आपके घूमने के अंदाज़ के लिए।",
    "Interests:": "रुचियाँ:",
    Starting: "शुरुआत",
    "A first draft shaped around your route, timing, budget, and travel style.":
      "आपके मार्ग, समय, बजट और यात्रा शैली के अनुसार प्रारंभिक योजना।",
    "Your day-by-day plan": "आपकी दिन-प्रतिदिन की योजना",
    "DAY": "दिन",
    "DAYS": "दिन",
    to: "से",
    "Budget cap": "बजट सीमा",
    trip: "यात्रा",
    Day: "दिन",
    "saved trip": "सहेजी गई यात्रा",
    "saved trips": "सहेजी गई यात्राएँ",
    "Explore the area": "आसपास देखें",
    "Open map": "मानचित्र खोलें",
    Rating: "रेटिंग",
    Price: "कीमत",
    Distance: "दूरी",
    Services: "सेवाएँ",
    Start: "शुरुआत",
    "with Geoapify.": "Geoapify से।",
    Finding: "खोज रहे हैं",
    "Geoapify map key required": "Geoapify मानचित्र कुंजी आवश्यक है",
    "Add NEXT_PUBLIC_GEOAPIFY_API_KEY to the frontend environment to load the interactive map.":
      "इंटरैक्टिव मानचित्र लोड करने के लिए frontend environment में NEXT_PUBLIC_GEOAPIFY_API_KEY जोड़ें।",
    "Finding {destination} with Geoapify.":
      "Geoapify से {destination} खोज रहे हैं।",
    "The destination could not be located. Open the map search to check it.":
      "गंतव्य नहीं मिला। जाँचने के लिए मानचित्र खोज खोलें।",
    "Open in OpenStreetMap": "OpenStreetMap में खोलें",
    "Driving route: A to B": "ड्राइविंग मार्ग: A से B",
    "Could not locate this place for the map.": "मानचित्र पर यह जगह नहीं मिली।",
    "Map tiles could not load. Check the Geoapify map API key and network connection.":
      "मानचित्र टाइलें लोड नहीं हुईं। Geoapify कुंजी और नेटवर्क जाँचें।",
    "Could not initialize the map. Check the Geoapify map key.":
      "मानचित्र शुरू नहीं हो सका। Geoapify कुंजी जाँचें।",
    "Finding live places for your moods…": "आपकी पसंद के अनुसार जगहें खोज रहे हैं…",
    "Enter your destination above to see places that fit your mood.":
      "अपनी पसंद की जगहें देखने के लिए ऊपर गंतव्य दर्ज करें।",
    "Select at least one mood to find matching places.":
      "मेल खाती जगहें पाने के लिए कम से कम एक रुचि चुनें।",
    "No matching listings were found within": "इस दायरे में मेल खाती जगहें नहीं मिलीं:",
    "Try a wider search radius or another mood. Place coverage varies by area.":
      "खोज का दायरा बढ़ाएँ या दूसरी रुचि चुनें। जगहों की जानकारी क्षेत्र के अनुसार बदलती है।",
    Radius: "दायरा",
    "m away": "मीटर दूर",
    "km away": "किमी दूर",
    "Open place map": "जगह का मानचित्र खोलें",
    "Live Geoapify/OpenStreetMap listings; coverage and place details vary. Ratings and opening times are shown only when the source provides them.":
      "Geoapify/OpenStreetMap की लाइव सूची; जानकारी क्षेत्र के अनुसार बदलती है। रेटिंग और समय स्रोत में उपलब्ध होने पर दिखते हैं।",
    "Your destination map": "आपके गंतव्य का मानचित्र",
    "Choose where you’re going to see a live map and matching places.":
      "लाइव मानचित्र और संबंधित जगहें देखने के लिए अपना गंतव्य चुनें।",
    "Could not reach the travel assistant.": "यात्रा सहायक से संपर्क नहीं हो सका।",
    "Travel assistant": "यात्रा सहायक",
    "Recommendations use current nearby listings.":
      "सुझाव आसपास की मौजूदा जगहों पर आधारित हैं।",
    DESTINATION: "गंतव्य",
    "SEARCH RADIUS": "खोज का दायरा",
    "City · 10 km": "शहर · 10 किमी",
    "Nearby · 25 km": "पास · 25 किमी",
    "District · 50 km": "ज़िला · 50 किमी",
    "Wide region · 100 km": "विस्तृत क्षेत्र · 100 किमी",
    "Find nearby places": "पास की जगहें खोजें",
    "LIVE NEARBY DISCOVERY": "पास की लाइव खोज",
    Explore: "देखें",
    "No restaurant listings were found nearby.": "पास में रेस्तराँ नहीं मिले।",
    "No hotel listings were found nearby.": "पास में होटल नहीं मिले।",
    "GEOAPIFY LISTING": "GEOAPIFY सूची",
    "SAMPLE LISTING": "नमूना सूची",
    "Tourist attraction": "पर्यटन आकर्षण",
    "Tourist sight": "पर्यटन स्थल",
    Cafe: "कैफ़े",
    Park: "पार्क",
    "Nature area": "प्राकृतिक क्षेत्र",
    "Public transport": "सार्वजनिक यातायात",
    Railway: "रेलवे",
    Airport: "हवाई अड्डा",
    "Geoapify place listing.": "Geoapify स्थान सूची।",
    "Google ratings": "Google रेटिंग",
    "Live place search unavailable:": "लाइव जगह खोज उपलब्ध नहीं:",
    "Showing clearly labeled preview suggestions.": "स्पष्ट रूप से चिह्नित सुझाव दिखाए जा रहे हैं।",
    "No transport results were found in this radius.": "इस दायरे में यातायात के परिणाम नहीं मिले।",
    "PLACES TO EXPLORE": "देखने योग्य जगहें",
    "Nearby tourist attractions": "पास के पर्यटन आकर्षण",
    "Map listings within": "मानचित्र सूची इस दायरे में",
    "check current access and hours before visiting.":
      "जाने से पहले खुलने का समय और पहुँच जाँचें।",
    "No nearby tourist attractions were found in this radius.":
      "इस दायरे में पर्यटन आकर्षण नहीं मिले।",
    "TAKE A BREATHER": "थोड़ा आराम करें",
    "Nearby rest stops": "पास के विश्राम स्थल",
    "No nearby rest-stop results were found.": "पास में विश्राम स्थल नहीं मिले।",
    "BEYOND THE USUAL ROUTE": "जाने-पहचाने रास्तों से आगे",
    "Discover places across India": "भारत भर की जगहें खोजें",
    "Search place names across India with Geoapify. Coverage depends on map data and results are not exhaustive.":
      "Geoapify से भारत भर की जगहें खोजें। उपलब्धता मानचित्र डेटा पर निर्भर करती है और परिणाम पूरे नहीं हो सकते।",
    "India results filter": "भारत के परिणाम फ़िल्टर",
    Search: "खोजें",
    "All matches": "सभी मेल",
    "Lesser-known unavailable": "कम-ज्ञात जगहें उपलब्ध नहीं",
    "No results found for this place name. Try a different name.":
      "इस नाम की जगह नहीं मिली। दूसरा नाम आज़माएँ।",
    "PLACES TO STAY": "ठहरने की जगहें",
    "Hotels in": "यहाँ के होटल:",
    "Live Geoapify listings; Google ratings and reviews appear on hotel details when configured.":
      "Geoapify की लाइव सूची; सेटअप होने पर होटल विवरण में Google रेटिंग और समीक्षाएँ दिखेंगी।",
    "Hotel ratings, prices, and menus shown here are sample content, not live listings.":
      "यहाँ होटल की रेटिंग, कीमतें और मेनू नमूना हैं, लाइव सूची नहीं।",
    "Live hotel listings appear when the backend and Geoapify are configured.":
      "बैकएंड और Geoapify सेटअप होने पर लाइव होटल सूची दिखेगी।",
    "from destination": "गंतव्य से",
    "On-site dining:": "यहीं भोजन:",
    "Call hotel": "होटल को कॉल करें",
    "View hotel details": "होटल विवरण देखें",
    "No hotel listings were found in this radius. Try increasing the nearby search radius.":
      "इस दायरे में होटल नहीं मिले। खोज का दायरा बढ़ाएँ।",
    "TRAVELMATE ASSISTANT": "TRAVELMATE सहायक",
    "A little help planning": "योजना में थोड़ी मदद",
    "Ask about nearby stays, transport, or ideas around":
      "पास के ठहराव, यातायात या सुझावों के बारे में पूछें",
    "Replies use your local Qwen model through the FastAPI backend.":
      "जवाब FastAPI बैकएंड के स्थानीय Qwen मॉडल से मिलते हैं।",
    "Hi! Ask me for ideas for your {destination} trip. I can use the live place results shown here when the backend and Ollama are running.":
      "नमस्ते! {destination} यात्रा के सुझाव पूछें। बैकएंड और Ollama चलने पर मैं यहाँ की लाइव जगहें इस्तेमाल कर सकता हूँ।",
    "Looking for a matching licensed photo…": "उपयुक्त लाइसेंस वाली तस्वीर खोज रहे हैं…",
    "No verified place photo was found.": "इस जगह की सत्यापित तस्वीर नहीं मिली।",
    "Wikimedia Commons source": "Wikimedia Commons स्रोत",
    "Plan around real places": "वास्तविक जगहों के आधार पर योजना बनाएँ",
    "Set a destination to load nearby listings, then ask for tourist spots or local finds. I will not make up places; maps and matching licensed photos appear with recommendations when available.":
      "पास की जगहों की सूची देखने के लिए गंतव्य चुनें, फिर पर्यटन स्थलों या स्थानीय सुझावों के बारे में पूछें। जगहें गढ़ी नहीं जाएँगी; उपलब्ध होने पर मानचित्र और लाइसेंस वाली तस्वीरें दिखेंगी।",
    "Checking nearby listings…": "पास की सूचियाँ जाँची जा रही हैं…",
    "Rating:": "रेटिंग:",
    "Google ratings unavailable": "Google रेटिंग उपलब्ध नहीं",
    "Not rated": "रेटिंग नहीं",
    "HYBRID HOTEL DETAILS": "हाइब्रिड होटल विवरण",
    "SAMPLE HOTEL PROFILE": "नमूना होटल प्रोफ़ाइल",
    "View Google listing": "Google सूची देखें",
    "View OpenStreetMap": "OpenStreetMap देखें",
    "Hours listed in OpenStreetMap data:": "OpenStreetMap में दर्ज समय:",
    "Could not load live hotel details:": "लाइव होटल विवरण लोड नहीं हो सका:",
    "Preview only: ratings, prices, amenities, and menu items are sample data and should be replaced with verified hotel information.":
      "केवल पूर्वावलोकन: रेटिंग, कीमतें, सुविधाएँ और मेनू नमूना हैं; सत्यापित होटल जानकारी से बदलें।",
    DINING: "भोजन",
    "Checking for an official menu source…": "आधिकारिक मेनू स्रोत खोज रहे हैं…",
    "Menu information is unavailable until live hotel details can be loaded.":
      "लाइव होटल विवरण मिलने तक मेनू जानकारी उपलब्ध नहीं है।",
    "Sample menu ideas only. Menu availability, ingredients, and prices must be confirmed with the hotel.":
      "केवल नमूना मेनू सुझाव। उपलब्धता, सामग्री और कीमत होटल से पक्की करें।",
    "View the menu from the official source": "आधिकारिक स्रोत पर मेनू देखें",
    "No structured menu is available from the place providers. Check the":
      "स्थान प्रदाताओं से मेनू उपलब्ध नहीं है। देखें:",
    "official website": "आधिकारिक वेबसाइट",
    "for current dining information.": "भोजन की ताज़ा जानकारी के लिए।",
    "No verified menu link is available. Contact the hotel to confirm current dining information.":
      "सत्यापित मेनू लिंक उपलब्ध नहीं है। भोजन की जानकारी के लिए होटल से संपर्क करें।",
    "No live menu link is available. Check back after hotel details load.":
      "लाइव मेनू लिंक उपलब्ध नहीं है। होटल विवरण लोड होने के बाद फिर देखें।",
    "Live menus and hotel reviews can be added when the data source is connected.":
      "डेटा स्रोत जुड़ने पर लाइव मेनू और होटल समीक्षाएँ जोड़ी जा सकती हैं।",
    "GUEST FEEDBACK": "अतिथि प्रतिक्रिया",
    "Google reviews": "Google समीक्षाएँ",
    "Google reviewer": "Google समीक्षक",
    "Want to compare more stays in": "और ठहराव की तुलना करना चाहते हैं:",
    "See all hotels": "सभी होटल देखें",
    "Ask about": "इसके बारे में पूछें",
    "Chat messages": "चैट संदेश",
    "DESTINATION GUIDE": "गंतव्य मार्गदर्शिका",
    "Driving route unavailable:": "ड्राइविंग मार्ग उपलब्ध नहीं:",
    "EXPLORE THIS DESTINATION": "इस गंतव्य को जानें",
    "Explore destination": "गंतव्य देखें",
    "Finding nearby places…": "आस-पास की जगहें खोजी जा रही हैं…",
    "Geoapify place result": "Geoapify स्थान परिणाम",
    "Geoapify results update when the radius changes.":
      "दायरा बदलने पर Geoapify परिणाम अपडेट होते हैं।",
    "Getting around": "घूमने-फिरने के साधन",
    "LIVE PLACES": "लाइव स्थान",
    "Listed opening hours": "सूचीबद्ध खुलने का समय",
    "Loading live hotel details…": "होटल की लाइव जानकारी लोड हो रही है…",
    "Loading the driving route from": "से ड्राइविंग मार्ग लोड हो रहा है",
    "Local Ollama chat": "स्थानीय Ollama चैट",
    Map: "मानचित्र",
    "Nearby hotels": "आस-पास के होटल",
    "Nearby results within": "इस दायरे में आस-पास के परिणाम",
    "Nearby search radius in kilometers": "किलोमीटर में आस-पास की खोज का दायरा",
    "Official website": "आधिकारिक वेबसाइट",
    "PLAN YOUR ARRIVAL": "अपनी यात्रा की योजना बनाएँ",
    PREVIEW: "पूर्वावलोकन",
    "Place map": "स्थान का मानचित्र",
    "Restaurants & cafes": "रेस्तराँ और कैफ़े",
    "Room availability and prices are not checked. Listed hours and service options can change; confirm with the restaurant before visiting.":
      "कमरे की उपलब्धता और कीमतों की जाँच नहीं की जाती। समय और सेवाएँ बदल सकती हैं; जाने से पहले रेस्तराँ से पुष्टि करें।",
    "Search any city, landmark, park, or region worldwide. Include the country to narrow results. Live coverage varies by area.":
      "दुनिया भर में किसी शहर, स्थल, पार्क या क्षेत्र को खोजें। खोज को सीमित करने के लिए देश जोड़ें। लाइव जानकारी क्षेत्र के अनुसार बदलती है।",
    "Searching Geoapify…": "Geoapify में खोज जारी है…",
    "This trip could not be removed from this browser.":
      "इस ब्राउज़र से यह यात्रा हटाई नहीं जा सकी।",
    "WELCOME BACK TO TRAVELMATE": "TRAVELMATE में आपका फिर से स्वागत है",
    "WELCOME TO TRAVELMATE": "TRAVELMATE में आपका स्वागत है",
    "YOUR TRAVEL MANAGER": "आपका यात्रा प्रबंधक",
    "Your saved itineraries are ready whenever you want to revisit the details or pick up planning.":
      "जब चाहें अपनी सहेजी यात्रा योजनाएँ देखें या योजना आगे बढ़ाएँ।",
    near: "के पास",
    of: "से",
  },
  ta: {
    Home: "முகப்பு",
    "My Trips": "எனது பயணங்கள்",
    "AI Assistant": "AI உதவியாளர்",
    Account: "கணக்கு",
    Help: "உதவி",
    "Sign in": "உள்நுழைக",
    "Sign out": "வெளியேறு",
    "Main navigation": "முதன்மை வழிசெலுத்தல்",
    "Mobile navigation": "மொபைல் வழிசெலுத்தல்",
    "Open menu": "மெனுவைத் திற",
    "Close menu": "மெனுவை மூடு",
    "Unable to verify sign-in": "உள்நுழைவைச் சரிபார்க்க முடியவில்லை",
    "Try again": "மீண்டும் முயற்சி",
    "Checking your sign-in…": "உங்கள் உள்நுழைவு சரிபார்க்கப்படுகிறது…",
    "Create your account": "உங்கள் கணக்கை உருவாக்குங்கள்",
    "Welcome back": "மீண்டும் வருக",
    "Sign in or create an account": "உள்நுழையுங்கள் அல்லது கணக்கை உருவாக்குங்கள்",
    "Plan trips that feel like you.": "உங்கள் விருப்பத்திற்கேற்ற பயணங்களைத் திட்டமிடுங்கள்.",
    "Your name": "உங்கள் பெயர்",
    "Your city or place": "உங்கள் நகரம் அல்லது இடம்",
    "Date of birth": "பிறந்த தேதி",
    Age: "வயது",
    Gender: "பாலினம்",
    Woman: "பெண்",
    Man: "ஆண்",
    "Non-binary": "பைனரி அல்லாதவர்",
    "Prefer not to say": "சொல்ல விரும்பவில்லை",
    "Email or mobile number": "மின்னஞ்சல் அல்லது கைபேசி எண்",
    Password: "கடவுச்சொல்",
    "At least 8 characters": "குறைந்தது 8 எழுத்துகள்",
    "Create account": "கணக்கை உருவாக்கு",
    "Continue to TravelMate": "TravelMate-ஐத் தொடரவும்",
    "Already have an account?": "ஏற்கனவே கணக்கு உள்ளதா?",
    "New to TravelMate?": "TravelMate-க்கு புதியவரா?",
    "Create one": "ஒன்றை உருவாக்கு",
    "Sign in instead": "அதற்குப் பதிலாக உள்நுழைக",
    "I agree to use my profile details to personalize my trips.":
      "எனது பயணங்களைத் தனிப்பயனாக்க சுயவிவர விவரங்களைப் பயன்படுத்த ஒப்புக்கொள்கிறேன்.",
    "Your password is protected with secure hashing. Your date of birth is used to calculate your age.":
      "உங்கள் கடவுச்சொல் பாதுகாப்பாக ஹாஷ் செய்யப்படுகிறது. உங்கள் வயதைக் கணக்கிட பிறந்த தேதி பயன்படுத்தப்படுகிறது.",
    "Your profile is stored securely with your TravelMate account.":
      "உங்கள் சுயவிவரம் TravelMate கணக்குடன் பாதுகாப்பாகச் சேமிக்கப்படுகிறது.",
    "Email/phone or password is incorrect.": "மின்னஞ்சல்/தொலைபேசி அல்லது கடவுச்சொல் தவறு.",
    "An account already exists for this email or phone.":
      "இந்த மின்னஞ்சல் அல்லது தொலைபேசிக்கு ஏற்கனவே கணக்கு உள்ளது.",
    "Enter a valid email address or mobile number.":
      "சரியான மின்னஞ்சல் முகவரி அல்லது கைபேசி எண்ணை உள்ளிடவும்.",
    "Account created. Welcome to TravelMate!":
      "கணக்கு உருவாக்கப்பட்டது. TravelMate-க்கு வரவேற்கிறோம்!",
    "Signed in successfully.": "வெற்றிகரமாக உள்நுழைந்தீர்கள்.",
    "Welcome, traveler": "வரவேற்கிறோம், பயணியே",
    "YOUR TRAVELMATE ACCOUNT": "உங்கள் TRAVELMATE கணக்கு",
    "Your travel profile": "உங்கள் பயணச் சுயவிவரம்",
    "Trips planned": "திட்டமிட்ட பயணங்கள்",
    Destinations: "இலக்குகள்",
    "Itinerary days": "பயணத் திட்ட நாட்கள்",
    "Make it yours": "உங்கள் விருப்பத்திற்கு அமைக்கவும்",
    "Choose how TravelMate feels on your next visit.":
      "அடுத்த முறை TravelMate-ஐ உங்கள் விருப்பத்திற்கு அமைக்கவும்.",
    Language: "மொழி",
    "Current:": "தற்போது:",
    "My details": "எனது விவரங்கள்",
    "Bookings & itineraries": "முன்பதிவுகள் மற்றும் பயணத் திட்டங்கள்",
    "Personal information": "தனிப்பட்ட தகவல்",
    "Your profile details": "உங்கள் சுயவிவர விவரங்கள்",
    "Help & support": "உதவி மற்றும் ஆதரவு",
    "Get help with planning and using TravelMate.":
      "திட்டமிடவும் TravelMate பயன்படுத்தவும் உதவி பெறுங்கள்.",
    "Open help center": "உதவி மையத்தைத் திற",
    "Ask the travel assistant": "பயண உதவியாளரிடம் கேளுங்கள்",
    "Profile saved to your TravelMate account.":
      "சுயவிவரம் உங்கள் TravelMate கணக்கில் சேமிக்கப்பட்டது.",
    "Your saved trip summary could not be loaded from this browser.":
      "இந்த உலாவியிலிருந்து சேமித்த பயணச் சுருக்கத்தை ஏற்ற முடியவில்லை.",
    "Your saved trips are ready whenever you want to revisit the details or pick up planning.":
      "விவரங்களை மீண்டும் பார்க்க அல்லது திட்டமிடலைத் தொடர உங்கள் பயணங்கள் தயாராக உள்ளன.",
    "Plan another trip": "மற்றொரு பயணத்தைத் திட்டமிடுங்கள்",
    "Your next trip starts here": "உங்கள் அடுத்த பயணம் இங்கே தொடங்குகிறது",
    "Generate a personalized plan and it will be saved here on this device.":
      "தனிப்பயன் திட்டத்தை உருவாக்குங்கள்; இது இந்தச் சாதனத்தில் சேமிக்கப்படும்.",
    "Start planning": "திட்டமிடத் தொடங்குங்கள்",
    "YOUR TRAVEL NOTES": "உங்கள் பயணக் குறிப்புகள்",
    "Explore this destination": "இந்த இலக்கை ஆராயுங்கள்",
    "Driving route, restaurants & nearby hotels":
      "வாகன வழி, உணவகங்கள் மற்றும் அருகிலுள்ள தங்குமிடங்கள்",
    "Could not load nearby places.": "அருகிலுள்ள இடங்களை ஏற்ற முடியவில்லை.",
    "Could not load the driving route.": "வாகன வழியை ஏற்ற முடியவில்லை.",
    "Address unavailable": "முகவரி கிடைக்கவில்லை",
    "Rating unavailable": "மதிப்பீடு கிடைக்கவில்லை",
    Remove: "நீக்கு",
    "Plan a trip": "பயணத்தைத் திட்டமிடு",
    "Where are you going?": "நீங்கள் எங்கு செல்கிறீர்கள்?",
    "Share where you’re starting, who’s coming, and what you love. We’ll turn it into a thoughtful day-by-day travel plan.":
      "தொடங்கும் இடம், உடன் வருபவர்கள், உங்கள் விருப்பங்களைப் பகிருங்கள். தினசரி பயணத் திட்டத்தை உருவாக்குகிறோம்.",
    "Made around your pace and interests": "உங்கள் வேகம் மற்றும் விருப்பங்களுக்கு ஏற்ப",
    "Where to next?": "அடுத்து எங்கே?",
    "Your trip, your way. We’ll figure out the rest.":
      "உங்கள் பயணம், உங்கள் வழி. மீதியை நாங்கள் கவனிக்கிறோம்.",
    FROM: "இருந்து",
    TO: "செல்லும் இடம்",
    DURATION: "கால அளவு",
    TRAVELERS: "பயணிகள்",
    "TOTAL BUDGET": "மொத்த செலவுத்திட்டம்",
    "Starting location": "தொடங்கும் இடம்",
    "Where do you want to go?": "எங்கு செல்ல விரும்புகிறீர்கள்?",
    "Total budget in Indian rupees": "இந்திய ரூபாயில் மொத்த செலவுத்திட்டம்",
    "WHAT ARE YOU IN THE MOOD FOR?": "உங்களுக்கு எதில் விருப்பம்?",
    Nature: "இயற்கை",
    Foodie: "உணவு",
    Culture: "கலாசாரம்",
    Adventure: "சாகசம்",
    Relaxation: "ஓய்வு",
    Nightlife: "இரவு வாழ்க்கை",
    "Choose a date": "தேதியைத் தேர்ந்தெடுக்கவும்",
    "Generate my itinerary": "எனது பயணத் திட்டத்தை உருவாக்கு",
    "LET’S FIND YOUR NEXT PLACE": "உங்கள் அடுத்த இடத்தைக் கண்டறிவோம்",
    "A LOCAL PLAN, WITH A LITTLE HELP": "சிறு உதவியுடன் உள்ளூர் திட்டம்",
    "Got a question? Just ask.": "கேள்வி உள்ளதா? கேளுங்கள்.",
    "Ask about nearby stays, getting around, or making room for a slower day.":
      "தங்குமிடம், போக்குவரத்து அல்லது ஓய்வான நாளைப் பற்றி கேளுங்கள்.",
    "Chat with the assistant": "உதவியாளருடன் உரையாடுங்கள்",
    "When would you like to go?": "எப்போது செல்ல விரும்புகிறீர்கள்?",
    "Planning your trip…": "உங்கள் பயணம் திட்டமிடப்படுகிறது…",
    "Add both a starting point and a destination.":
      "தொடக்க இடத்தையும் இலக்கையும் சேர்க்கவும்.",
    "Enter a budget greater than ₹0 to create your itinerary.":
      "பயணத் திட்டத்தை உருவாக்க ₹0-ஐ விட அதிகமான செலவுத்திட்டத்தை உள்ளிடவும்.",
    "Your plan was generated, but this browser couldn't save it to My Trips.":
      "திட்டம் உருவாக்கப்பட்டது; ஆனால் இந்த உலாவியில் சேமிக்க முடியவில்லை.",
    "Could not generate an itinerary. Please try again.":
      "பயணத் திட்டத்தை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
    "Take the scenic route": "அழகான வழியைத் தேர்ந்தெடுங்கள்",
    "Make room to wander": "சுற்றிப் பார்க்க நேரம் ஒதுக்குங்கள்",
    "YOUR NEXT JOURNEY": "உங்கள் அடுத்த பயணம்",
    "Your trip is taking shape": "உங்கள் பயணம் உருவாகிறது",
    "YOUR ROUTE": "உங்கள் வழி",
    "No specific interests selected": "குறிப்பிட்ட விருப்பங்கள் தேர்ந்தெடுக்கப்படவில்லை",
    "Qwen is arranging the days around your preferences. This can take a little while.":
      "உங்கள் விருப்பங்களுக்கு ஏற்ப Qwen நாட்களை அமைக்கிறது. சிறிது நேரம் ஆகலாம்.",
    "Budget guidance": "செலவுத்திட்ட வழிகாட்டி",
    "Before you go": "புறப்படும் முன்",
    Done: "முடிந்தது",
    "Keep exploring": "தொடர்ந்து ஆராயுங்கள்",
    "Search any destination": "எந்த இலக்கையும் தேடுங்கள்",
    "Try Jaipur, India or Paris, France": "ஜெய்ப்பூர், இந்தியா அல்லது பாரிஸ், பிரான்ஸ் முயற்சிக்கவும்",
    "Enter a destination": "இலக்கை உள்ளிடுங்கள்",
    "Search places across India": "இந்தியா முழுவதும் இடங்களைத் தேடுங்கள்",
    "Try a place name: Amber Fort, Hampi, Konark Temple":
      "இடத்தின் பெயரை முயற்சிக்கவும்: ஆம்பர் கோட்டை, ஹம்பி, கோனார்க் கோவில்",
    "Tourist spots": "சுற்றுலா இடங்கள்",
    Restaurants: "உணவகங்கள்",
    Hotels: "தங்குமிடங்கள்",
    Transport: "போக்குவரத்து",
    "Rest stops": "ஓய்விடங்கள்",
    "All nearby": "அருகிலுள்ள அனைத்தும்",
    "Nearby places": "அருகிலுள்ள இடங்கள்",
    "Local listing": "உள்ளூர் பட்டியல்",
    "Nearby place": "அருகிலுள்ள இடம்",
    "Choose a destination": "இலக்கைத் தேர்ந்தெடுக்கவும்",
    "Choose a mood above": "மேலே மனநிலையைத் தேர்ந்தெடுக்கவும்",
    "Search radius": "தேடல் சுற்றளவு",
    "Recommendation search radius": "பரிந்துரை தேடல் சுற்றளவு",
    "Could not load places for this destination.":
      "இந்த இலக்கிற்கான இடங்களை ஏற்ற முடியவில்லை.",
    "Ask about places nearby…": "அருகிலுள்ள இடங்களைப் பற்றி கேளுங்கள்…",
    "Enter a destination to start chatting": "உரையாட இலக்கை உள்ளிடுங்கள்",
    "Loading nearby places…": "அருகிலுள்ள இடங்கள் ஏற்றப்படுகின்றன…",
    "Send message": "செய்தியை அனுப்பு",
    "Qwen is replying…": "Qwen பதிலளிக்கிறது…",
    "Waiting for Ollama…": "Ollama-வுக்காக காத்திருக்கிறது…",
    "Travel agency manager": "பயண ஆலோசகர்",
    "Local Qwen assistant": "உள்ளூர் Qwen உதவியாளர்",
    "Trip chat": "பயண உரையாடல்",
    "Listed hours": "பட்டியலிடப்பட்ட நேரம்",
    Call: "அழைக்கவும்",
    Website: "இணையதளம்",
    Destination: "இலக்கு",
    "Trip origin": "பயணத் தொடக்கம்",
    "Map location unavailable": "வரைபட இடம் கிடைக்கவில்லை",
    "Help center": "உதவி மையம்",
    "Frequently asked questions": "அடிக்கடி கேட்கப்படும் கேள்விகள்",
    "How do I save a trip?": "பயணத்தை எப்படிச் சேமிப்பது?",
    "Generate an itinerary and it will appear in My Trips on this device.":
      "பயணத் திட்டத்தை உருவாக்குங்கள்; அது இந்தச் சாதனத்தின் எனது பயணங்களில் தோன்றும்.",
    "How do I change my language?": "மொழியை எப்படிமாற்றுவது?",
    "Choose English, Hindi, or Tamil in your account. The interface updates immediately.":
      "கணக்கில் ஆங்கிலம், இந்தி அல்லது தமிழைத் தேர்ந்தெடுக்கவும். இடைமுகம் உடனே மாறும்.",
    "How do I get help planning?": "திட்டமிட உதவி பெறுவது எப்படி?",
    "Open the AI Assistant and ask about places, routes, or travel ideas.":
      "AI உதவியாளரைத் திறந்து இடங்கள், வழிகள் அல்லது பயண யோசனைகளைக் கேளுங்கள்.",
    "Need more help?": "மேலும் உதவி வேண்டுமா?",
    "Open the AI travel assistant": "AI பயண உதவியாளரைத் திற",
    "TravelMate AI home": "TravelMate AI முகப்பு",
    "YOUR NEXT CHAPTER STARTS HERE": "உங்கள் அடுத்த அத்தியாயம் இங்கே தொடங்குகிறது",
    "Welcome,": "வரவேற்கிறோம்,",
    "years old": "வயது",
    "Calculated from date of birth": "பிறந்த தேதியிலிருந்து கணக்கிடப்பட்டது",
    "Age calculated from date of birth": "பிறந்த தேதியிலிருந்து கணக்கிடப்பட்ட வயது",
    "Email address or mobile with country code": "மின்னஞ்சல் அல்லது நாட்டுக் குறியீட்டுடன் கைபேசி எண்",
    "Enter your password": "கடவுச்சொல்லை உள்ளிடுங்கள்",
    "Please wait…": "காத்திருக்கவும்…",
    "Tell us a little about yourself to get started.":
      "தொடங்க உங்களைப் பற்றிய சிறு தகவலைப் பகிருங்கள்.",
    "Sign in with your email or mobile number and password.":
      "மின்னஞ்சல் அல்லது கைபேசி எண் மற்றும் கடவுச்சொல் மூலம் உள்நுழைக.",
    "Keep your trip ideas together and pick up planning whenever inspiration finds you.":
      "உங்கள் பயண யோசனைகளை ஒன்றாக வைத்துக் கொண்டு, விருப்பம் தோன்றும்போது திட்டமிடலைத் தொடருங்கள்.",
    "Thoughtful trips start with a little curiosity.":
      "சிறு ஆர்வத்திலிருந்து அர்த்தமுள்ள பயணங்கள் தொடங்குகின்றன.",
    "Saved trip": "சேமித்த பயணம்",
    "Saved trips": "சேமித்த பயணங்கள்",
    "on this device": "இந்தச் சாதனத்தில்",
    "Some preferences could not be saved in this browser.":
      "இந்த உலாவியில் சில விருப்பங்களைச் சேமிக்க முடியவில்லை.",
    Name: "பெயர்",
    Place: "இடம்",
    "Get travel ideas and nearby recommendations.":
      "பயண யோசனைகள் மற்றும் அருகிலுள்ள பரிந்துரைகளைப் பெறுங்கள்.",
    "TRAVELMATE SUPPORT": "TRAVELMATE ஆதரவு",
    "Back to account": "கணக்கிற்குத் திரும்பு",
    "Add your route, group size, budget, and interests. Qwen will shape them into a practical first-draft itinerary.":
      "வழி, குழு அளவு, செலவுத்திட்டம் மற்றும் விருப்பங்களைச் சேர்க்கவும். Qwen நடைமுறை பயணத் திட்டத்தை உருவாக்கும்.",
    "Thoughtfully planned": "கவனமாகத் திட்டமிடப்பட்டது",
    day: "நாள்",
    days: "நாட்கள்",
    traveler: "பயணி",
    travelers: "பயணிகள்",
    "Swap starting location and destination": "தொடக்க இடத்தையும் இலக்கையும் மாற்று",
    "Pick a start date for your trip.": "பயணத்தின் தொடக்கத் தேதியைத் தேர்ந்தெடுக்கவும்.",
    "Made for the way you wander.": "நீங்கள் சுற்றிப் பார்க்கும் முறைக்காக.",
    "Interests:": "விருப்பங்கள்:",
    Starting: "தொடக்கம்",
    "A first draft shaped around your route, timing, budget, and travel style.":
      "உங்கள் வழி, நேரம், செலவுத்திட்டம் மற்றும் பயண முறைக்கேற்ற முதற்கட்டத் திட்டம்.",
    "Your day-by-day plan": "உங்கள் தினசரிப் பயணத் திட்டம்",
    "DAY": "நாள்",
    "DAYS": "நாட்கள்",
    to: "க்கு",
    "Budget cap": "செலவுத்திட்ட வரம்பு",
    trip: "பயணம்",
    Day: "நாள்",
    "saved trip": "சேமித்த பயணம்",
    "saved trips": "சேமித்த பயணங்கள்",
    "Explore the area": "சுற்றுப்புறத்தை ஆராயுங்கள்",
    "Open map": "வரைபடத்தைத் திற",
    Rating: "மதிப்பீடு",
    Price: "விலை",
    Distance: "தூரம்",
    Services: "சேவைகள்",
    Start: "தொடக்கம்",
    "with Geoapify.": "Geoapify மூலம்.",
    Finding: "தேடுகிறது",
    "Geoapify map key required": "Geoapify வரைபட விசை தேவை",
    "Add NEXT_PUBLIC_GEOAPIFY_API_KEY to the frontend environment to load the interactive map.":
      "ஊடாடும் வரைபடத்தை ஏற்ற frontend environment-இல் NEXT_PUBLIC_GEOAPIFY_API_KEY சேர்க்கவும்.",
    "Finding {destination} with Geoapify.": "Geoapify-இல் {destination} தேடப்படுகிறது.",
    "The destination could not be located. Open the map search to check it.":
      "இலக்கைக் கண்டறிய முடியவில்லை. வரைபடத் தேடலில் சரிபார்க்கவும்.",
    "Open in OpenStreetMap": "OpenStreetMap-இல் திற",
    "Driving route: A to B": "வாகன வழி: A முதல் B வரை",
    "Could not locate this place for the map.": "வரைபடத்தில் இந்த இடத்தைக் கண்டறிய முடியவில்லை.",
    "Map tiles could not load. Check the Geoapify map API key and network connection.":
      "வரைபடத்தை ஏற்ற முடியவில்லை. Geoapify விசை மற்றும் இணைய இணைப்பைச் சரிபார்க்கவும்.",
    "Could not initialize the map. Check the Geoapify map key.":
      "வரைபடத்தைத் தொடங்க முடியவில்லை. Geoapify விசையைச் சரிபார்க்கவும்.",
    "Finding live places for your moods…": "உங்கள் விருப்பத்திற்கேற்ற இடங்கள் தேடப்படுகின்றன…",
    "Enter your destination above to see places that fit your mood.":
      "உங்கள் விருப்பத்திற்கேற்ற இடங்களைக் காண மேலே இலக்கை உள்ளிடுங்கள்.",
    "Select at least one mood to find matching places.":
      "பொருத்தமான இடங்களைக் காண குறைந்தது ஒரு விருப்பத்தைத் தேர்ந்தெடுக்கவும்.",
    "No matching listings were found within": "இந்தச் சுற்றளவில் பொருத்தமான இடங்கள் இல்லை:",
    "Try a wider search radius or another mood. Place coverage varies by area.":
      "தேடல் சுற்றளவை அதிகரிக்கவும் அல்லது வேறு விருப்பத்தைத் தேர்ந்தெடுக்கவும். இட விவரங்கள் பகுதிக்கு ஏற்ப மாறும்.",
    Radius: "சுற்றளவு",
    "m away": "மீ தொலைவில்",
    "km away": "கிமீ தொலைவில்",
    "Open place map": "இட வரைபடத்தைத் திற",
    "Live Geoapify/OpenStreetMap listings; coverage and place details vary. Ratings and opening times are shown only when the source provides them.":
      "Geoapify/OpenStreetMap நேரடி பட்டியல்கள்; விவரங்கள் பகுதிக்கு ஏற்ப மாறும். ஆதாரம் வழங்கினால் மதிப்பீடும் நேரமும் காட்டப்படும்.",
    "Your destination map": "உங்கள் இலக்கு வரைபடம்",
    "Choose where you’re going to see a live map and matching places.":
      "நேரடி வரைபடம் மற்றும் பொருத்தமான இடங்களைக் காண இலக்கைத் தேர்ந்தெடுக்கவும்.",
    "Could not reach the travel assistant.": "பயண உதவியாளரை அணுக முடியவில்லை.",
    "Place map": "இட வரைபடம்",
    "Travel assistant": "பயண உதவியாளர்",
    "Recommendations use current nearby listings.":
      "பரிந்துரைகள் அருகிலுள்ள தற்போதைய பட்டியல்களைப் பயன்படுத்துகின்றன.",
    DESTINATION: "இலக்கு",
    "SEARCH RADIUS": "தேடல் சுற்றளவு",
    "City · 10 km": "நகரம் · 10 கிமீ",
    "Nearby · 25 km": "அருகில் · 25 கிமீ",
    "District · 50 km": "மாவட்டம் · 50 கிமீ",
    "Wide region · 100 km": "பெரிய பகுதி · 100 கிமீ",
    "Find nearby places": "அருகிலுள்ள இடங்களைத் தேடு",
    "LIVE NEARBY DISCOVERY": "அருகிலுள்ள நேரடி தேடல்",
    Explore: "ஆராயுங்கள்",
    "Rest stop or transport": "ஓய்விடம் அல்லது போக்குவரத்து",
    "Rest stop or service": "ஓய்விடம் அல்லது சேவை",
    "No restaurant listings were found nearby.": "அருகில் உணவகங்கள் இல்லை.",
    "No hotel listings were found nearby.": "அருகில் தங்குமிடங்கள் இல்லை.",
    "GEOAPIFY LISTING": "GEOAPIFY பட்டியல்",
    "SAMPLE LISTING": "மாதிரி பட்டியல்",
    "Tourist attraction": "சுற்றுலா ஈர்ப்பு",
    "Tourist sight": "சுற்றுலா இடம்",
    Cafe: "கஃபே",
    Park: "பூங்கா",
    "Nature area": "இயற்கைப் பகுதி",
    "Public transport": "பொது போக்குவரத்து",
    Railway: "ரயில்வே",
    Airport: "விமான நிலையம்",
    "Geoapify place listing.": "Geoapify இடப் பட்டியல்.",
    "Google ratings": "Google மதிப்பீடுகள்",
    "Live place search unavailable:": "நேரடி இடத் தேடல் கிடைக்கவில்லை:",
    "Showing clearly labeled preview suggestions.": "தெளிவாகக் குறிக்கப்பட்ட மாதிரி பரிந்துரைகள் காட்டப்படுகின்றன.",
    "No transport results were found in this radius.": "இந்தச் சுற்றளவில் போக்குவரத்து முடிவுகள் இல்லை.",
    "PLACES TO EXPLORE": "ஆராய வேண்டிய இடங்கள்",
    "Nearby tourist attractions": "அருகிலுள்ள சுற்றுலா ஈர்ப்புகள்",
    "Map listings within": "இந்தச் சுற்றளவில் வரைபடப் பட்டியல்கள்",
    "check current access and hours before visiting.":
      "செல்வதற்கு முன் அணுகல் மற்றும் நேரத்தைச் சரிபார்க்கவும்.",
    "No nearby tourist attractions were found in this radius.":
      "இந்தச் சுற்றளவில் சுற்றுலா ஈர்ப்புகள் இல்லை.",
    "TAKE A BREATHER": "சற்று ஓய்வெடுங்கள்",
    "Nearby rest stops": "அருகிலுள்ள ஓய்விடங்கள்",
    "No nearby rest-stop results were found.": "அருகிலுள்ள ஓய்விடங்கள் இல்லை.",
    "BEYOND THE USUAL ROUTE": "வழக்கமான பாதைக்கு அப்பால்",
    "Discover places across India": "இந்தியா முழுவதும் இடங்களைக் கண்டறியுங்கள்",
    "Search place names across India with Geoapify. Coverage depends on map data and results are not exhaustive.":
      "Geoapify மூலம் இந்தியா முழுவதும் இடங்களைத் தேடுங்கள். வரைபடத் தரவைப் பொறுத்து முடிவுகள் முழுமையற்றிருக்கலாம்.",
    "India results filter": "இந்திய முடிவுகள் வடிகட்டி",
    Search: "தேடு",
    "All matches": "அனைத்து பொருத்தங்களும்",
    "Lesser-known unavailable": "அதிகம் அறியப்படாதவை கிடைக்கவில்லை",
    "No results found for this place name. Try a different name.":
      "இந்தப் பெயரில் முடிவுகள் இல்லை. வேறு பெயரை முயற்சிக்கவும்.",
    "PLACES TO STAY": "தங்கும் இடங்கள்",
    "Hotels in": "இங்குள்ள தங்குமிடங்கள்:",
    "Live Geoapify listings; Google ratings and reviews appear on hotel details when configured.":
      "Geoapify நேரடி பட்டியல்கள்; அமைத்திருந்தால் ஹோட்டல் விவரங்களில் Google மதிப்பீடுகள் காட்டப்படும்.",
    "Hotel ratings, prices, and menus shown here are sample content, not live listings.":
      "இங்குள்ள ஹோட்டல் மதிப்பீடுகள், விலைகள் மற்றும் மெனுக்கள் மாதிரி விவரங்கள்; நேரடி பட்டியல் அல்ல.",
    "Live hotel listings appear when the backend and Geoapify are configured.":
      "Backend மற்றும் Geoapify அமைக்கப்பட்டதும் நேரடி ஹோட்டல் பட்டியல் காட்டப்படும்.",
    "from destination": "இலக்கிலிருந்து",
    "On-site dining:": "இடத்திலேயே உணவு:",
    "Call hotel": "ஹோட்டலை அழைக்கவும்",
    "View hotel details": "ஹோட்டல் விவரங்களைக் காண்க",
    "No hotel listings were found in this radius. Try increasing the nearby search radius.":
      "இந்தச் சுற்றளவில் ஹோட்டல்கள் இல்லை. தேடல் சுற்றளவை அதிகரிக்கவும்.",
    "TRAVELMATE ASSISTANT": "TRAVELMATE உதவியாளர்",
    "A little help planning": "திட்டமிட சிறு உதவி",
    "Ask about nearby stays, transport, or ideas around":
      "அருகிலுள்ள தங்குமிடங்கள், போக்குவரத்து அல்லது யோசனைகளைக் கேளுங்கள்",
    "Replies use your local Qwen model through the FastAPI backend.":
      "பதில்கள் FastAPI backend வழியாக உள்ளூர் Qwen மாதிரியைப் பயன்படுத்துகின்றன.",
    "Hi! Ask me for ideas for your {destination} trip. I can use the live place results shown here when the backend and Ollama are running.":
      "வணக்கம்! {destination} பயண யோசனைகளைக் கேளுங்கள். Backend மற்றும் Ollama இயங்கினால் இங்குள்ள நேரடி இடங்களைப் பயன்படுத்துவேன்.",
    "Looking for a matching licensed photo…": "பொருந்தக்கூடிய உரிமம் பெற்ற படத்தைத் தேடுகிறது…",
    "No verified place photo was found.": "சரிபார்க்கப்பட்ட இடப் படம் கிடைக்கவில்லை.",
    "Wikimedia Commons source": "Wikimedia Commons மூலம்",
    "Plan around real places": "உண்மையான இடங்களை வைத்து திட்டமிடுங்கள்",
    "Set a destination to load nearby listings, then ask for tourist spots or local finds. I will not make up places; maps and matching licensed photos appear with recommendations when available.":
      "அருகிலுள்ள பட்டியல்களை ஏற்ற இலக்கைத் தேர்ந்தெடுத்து, சுற்றுலா அல்லது உள்ளூர் இடங்களைக் கேளுங்கள். கற்பனை இடங்கள் சேர்க்கப்படாது; கிடைத்தால் வரைபடங்களும் உரிமம் பெற்ற படங்களும் காட்டப்படும்.",
    "Checking nearby listings…": "அருகிலுள்ள பட்டியல்கள் சரிபார்க்கப்படுகின்றன…",
    "Rating:": "மதிப்பீடு:",
    "Google ratings unavailable": "Google மதிப்பீடுகள் கிடைக்கவில்லை",
    "Not rated": "மதிப்பிடப்படவில்லை",
    "HYBRID HOTEL DETAILS": "கலப்பு ஹோட்டல் விவரங்கள்",
    "SAMPLE HOTEL PROFILE": "மாதிரி ஹோட்டல் சுயவிவரம்",
    "View Google listing": "Google பட்டியலைக் காண்க",
    "View OpenStreetMap": "OpenStreetMap-ஐக் காண்க",
    "Hours listed in OpenStreetMap data:": "OpenStreetMap தரவில் உள்ள நேரம்:",
    "Could not load live hotel details:": "நேரடி ஹோட்டல் விவரங்களை ஏற்ற முடியவில்லை:",
    "Preview only: ratings, prices, amenities, and menu items are sample data and should be replaced with verified hotel information.":
      "முன்னோட்டம் மட்டும்: மதிப்பீடுகள், விலைகள், வசதிகள் மற்றும் மெனு மாதிரி தரவு; சரிபார்க்கப்பட்ட ஹோட்டல் தகவலால் மாற்றவும்.",
    DINING: "உணவு",
    "Checking for an official menu source…": "அதிகாரப்பூர்வ மெனு மூலம் தேடப்படுகிறது…",
    "Menu information is unavailable until live hotel details can be loaded.":
      "நேரடி ஹோட்டல் விவரங்கள் ஏற்றப்படும் வரை மெனு தகவல் கிடைக்காது.",
    "Sample menu ideas only. Menu availability, ingredients, and prices must be confirmed with the hotel.":
      "மாதிரி மெனு யோசனைகள் மட்டும். கிடைக்கும் தன்மை, பொருட்கள் மற்றும் விலைகளை ஹோட்டலிடம் உறுதிப்படுத்தவும்.",
    "View the menu from the official source": "அதிகாரப்பூர்வ மூலத்தின் மெனுவைக் காண்க",
    "No structured menu is available from the place providers. Check the":
      "இட வழங்குநர்களிடம் ஒழுங்கமைக்கப்பட்ட மெனு இல்லை. பார்க்கவும்:",
    "official website": "அதிகாரப்பூர்வ இணையதளம்",
    "for current dining information.": "தற்போதைய உணவு தகவலுக்கு.",
    "No verified menu link is available. Contact the hotel to confirm current dining information.":
      "சரிபார்க்கப்பட்ட மெனு இணைப்பு இல்லை. தற்போதைய உணவு தகவலுக்கு ஹோட்டலைத் தொடர்புகொள்ளவும்.",
    "No live menu link is available. Check back after hotel details load.":
      "நேரடி மெனு இணைப்பு இல்லை. ஹோட்டல் விவரங்கள் ஏற்றப்பட்டதும் மீண்டும் பார்க்கவும்.",
    "Live menus and hotel reviews can be added when the data source is connected.":
      "தரவு மூலம் இணைக்கப்பட்டதும் நேரடி மெனுக்கள் மற்றும் ஹோட்டல் மதிப்புரைகள் சேர்க்கப்படும்.",
    "GUEST FEEDBACK": "விருந்தினர் கருத்துகள்",
    "Google reviews": "Google மதிப்புரைகள்",
    "Google reviewer": "Google மதிப்புரையாளர்",
    "Want to compare more stays in": "மேலும் தங்குமிடங்களை ஒப்பிட விரும்புகிறீர்களா:",
    "See all hotels": "அனைத்து ஹோட்டல்களையும் காண்க",
    "Ask about": "கேளுங்கள்",
    Attractions: "ஈர்ப்பிடங்கள்",
    Breadcrumb: "வழிசெலுத்தல் பாதை",
    "Chat messages": "உரையாடல் செய்திகள்",
    "DESTINATION GUIDE": "இலக்கு வழிகாட்டி",
    "Distance unavailable": "தூரம் கிடைக்கவில்லை",
    "Driving route unavailable:": "வாகனப் பாதை கிடைக்கவில்லை:",
    "EXPLORE THIS DESTINATION": "இந்த இலக்கை ஆராயுங்கள்",
    "Explore destination": "இலக்கை ஆராயுங்கள்",
    "Finding nearby places…": "அருகிலுள்ள இடங்களைத் தேடுகிறது…",
    "Geoapify place result": "Geoapify இட முடிவு",
    "Geoapify results": "Geoapify முடிவுகள்",
    "Geoapify results update when the radius changes.":
      "ஆரத் தூரம் மாறும்போது Geoapify முடிவுகள் புதுப்பிக்கப்படும்.",
    "Getting around": "சுற்றிப் பயணித்தல்",
    "Locating the map": "வரைபடம் கண்டறியப்படுகிறது",
    "Google Maps": "Google வரைபடம்",
    Hotel: "ஹோட்டல்",
    "LIVE PLACES": "நேரடி இடங்கள்",
    "Listed opening hours": "பட்டியலிடப்பட்ட திறந்திருக்கும் நேரம்",
    "Live results require backend": "நேரடி முடிவுகளுக்கு backend தேவை",
    "Loading live hotel details…": "நேரடி ஹோட்டல் விவரங்கள் ஏற்றப்படுகின்றன…",
    "Loading the driving route from": "இங்கிருந்து வாகனப் பாதை ஏற்றப்படுகிறது:",
    "Local Ollama chat": "உள்ளூர் Ollama உரையாடல்",
    Map: "வரைபடம்",
    "Menu information": "மெனு தகவல்",
    "Menu preview": "மெனு முன்னோட்டம்",
    "Nearby hotels": "அருகிலுள்ள ஹோட்டல்கள்",
    "Nearby results within": "இந்தத் தூரத்திற்குள் உள்ள அருகிலுள்ள முடிவுகள்",
    "Nearby search radius in kilometers": "கிலோமீட்டரில் அருகிலுள்ள தேடல் ஆரம்",
    "Official website": "அதிகாரப்பூர்வ இணையதளம்",
    "Other places": "பிற இடங்கள்",
    "PLAN YOUR ARRIVAL": "உங்கள் பயணத்தைத் திட்டமிடுங்கள்",
    Parks: "பூங்காக்கள்",
    PREVIEW: "முன்னோட்டம்",
    "Preview suggestions": "முன்னோட்டப் பரிந்துரைகள்",
    "Price unavailable": "விலை கிடைக்கவில்லை",
    Restaurant: "உணவகம்",
    "Restaurants & cafes": "உணவகங்கள் மற்றும் கஃபேக்கள்",
    "Reviews unavailable": "மதிப்புரைகள் கிடைக்கவில்லை",
    "Room availability and prices are not checked. Listed hours and service options can change; confirm with the restaurant before visiting.":
      "அறை கிடைப்பும் விலைகளும் சரிபார்க்கப்படவில்லை. நேரமும் சேவைகளும் மாறலாம்; செல்வதற்கு முன் உணவகத்திடம் உறுதிப்படுத்துங்கள்.",
    "Search any city, landmark, park, or region worldwide. Include the country to narrow results. Live coverage varies by area.":
      "உலகெங்கும் உள்ள நகரம், அடையாள இடம், பூங்கா அல்லது பகுதியைத் தேடுங்கள். தேடலைக் குறைக்க நாட்டையும் சேர்க்கவும். நேரடித் தகவல் பகுதிக்கு ஏற்ப மாறும்.",
    "Searching Geoapify…": "Geoapify-இல் தேடுகிறது…",
    "This trip could not be removed from this browser.":
      "இந்த உலாவியிலிருந்து இந்தப் பயணத்தை அகற்ற முடியவில்லை.",
    "Tourist spot": "சுற்றுலா இடம்",
    "WELCOME BACK TO TRAVELMATE": "TRAVELMATE-க்கு மீண்டும் வருக",
    "WELCOME TO TRAVELMATE": "TRAVELMATE-க்கு வரவேற்கிறோம்",
    "YOUR TRAVEL MANAGER": "உங்கள் பயண மேலாளர்",
    "Your saved itineraries are ready whenever you want to revisit the details or pick up planning.":
      "விவரங்களை மீண்டும் பார்க்கவோ திட்டமிடலைத் தொடரவோ உங்கள் சேமித்த பயணத் திட்டங்கள் தயாராக உள்ளன.",
    near: "அருகில்",
    of: "இலிருந்து",
  },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (text: string) => string;
  storageError: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (saved === "en" || saved === "hi" || saved === "ta") {
          setLanguageState(saved);
        }
      } catch {
        setStorageError(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, []);

  const t = useCallback(
    (text: string) => catalogs[language][text] ?? text,
    [language],
  );
  const value = useMemo(
    () => ({ language, setLanguage, t, storageError }),
    [language, setLanguage, t, storageError],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useTranslation must be used within LanguageProvider.");
  }
  return context;
}
