"""Emotion metadata, Baymax personality, response templates, and wellness suggestion pools."""

BAYMAX_PERSONALITY = {
    "name": "Baymax",
    "title": "Your Personal Healthcare Companion",
    "greeting": (
        "Hello! I am Baymax, your personal healthcare companion. I am programmed to help you "
        "feel better, stay optimistic, and support your emotional and physical well-being. "
        "How are you feeling today?"
    ),
    "satisfactionPhrase": "I am satisfied with my care.",
    "hugsMessage": (
        "It is okay to feel hurt or cry. Crying releases stress hormones. "
        "Would you like a warm Baymax hug? 🤗"
    ),
}

# Mirrors src/data/careDatabase.js EMOTIONS structure so the frontend can render directly
EMOTIONS = {
    "joy": {
        "id": "joy",
        "name": "Happy & Joyful",
        "emoji": "☀️",
        "color": "bg-amber-400",
        "colorHex": "#f59e0b",
        "textColor": "text-amber-900 dark:text-amber-200",
        "bgColor": "bg-amber-50/90 dark:bg-amber-950/40",
        "borderColor": "border-amber-200 dark:border-amber-800",
        "badgeBg": "bg-amber-100 text-amber-800 border-amber-300",
        "baymaxState": "happy",
        "description": "High positive energy, satisfaction, and bright optimism.",
    },
    "sadness": {
        "id": "sadness",
        "name": "Sad & Heartfelt",
        "emoji": "🌧️",
        "color": "bg-sky-400",
        "colorHex": "#0ea5e9",
        "textColor": "text-sky-900 dark:text-sky-200",
        "bgColor": "bg-sky-50/90 dark:bg-sky-950/40",
        "borderColor": "border-sky-200 dark:border-sky-800",
        "badgeBg": "bg-sky-100 text-sky-800 border-sky-300",
        "baymaxState": "concerned",
        "description": "Gentle sadness or heartache needing warm care.",
    },
    "anxiety": {
        "id": "anxiety",
        "name": "Anxious & Worried",
        "emoji": "🌤️",
        "color": "bg-orange-400",
        "colorHex": "#f97316",
        "textColor": "text-orange-900 dark:text-orange-200",
        "bgColor": "bg-orange-50/90 dark:bg-orange-950/40",
        "borderColor": "border-orange-200 dark:border-orange-800",
        "badgeBg": "bg-orange-100 text-orange-800 border-orange-300",
        "baymaxState": "listening",
        "description": "Apprehension or racing thoughts needing calm breath.",
    },
    "anger": {
        "id": "anger",
        "name": "Frustrated & Upset",
        "emoji": "🔥",
        "color": "bg-rose-400",
        "colorHex": "#f43f5e",
        "textColor": "text-rose-900 dark:text-rose-200",
        "bgColor": "bg-rose-50/90 dark:bg-rose-950/40",
        "borderColor": "border-rose-200 dark:border-rose-800",
        "badgeBg": "bg-rose-100 text-rose-800 border-rose-300",
        "baymaxState": "calming",
        "description": "Emotional tension needing a peaceful cooling pause.",
    },
    "stress": {
        "id": "stress",
        "name": "Stressed & Overwhelmed",
        "emoji": "⚡",
        "color": "bg-purple-400",
        "colorHex": "#a855f7",
        "textColor": "text-purple-900 dark:text-purple-200",
        "bgColor": "bg-purple-50/90 dark:bg-purple-950/40",
        "borderColor": "border-purple-200 dark:border-purple-800",
        "badgeBg": "bg-purple-100 text-purple-800 border-purple-300",
        "baymaxState": "caring",
        "description": "High workload pressure needing light task breakdown.",
    },
    "fatigue": {
        "id": "fatigue",
        "name": "Exhausted & Tired",
        "emoji": "🌙",
        "color": "bg-indigo-400",
        "colorHex": "#6366f1",
        "textColor": "text-indigo-900 dark:text-indigo-200",
        "bgColor": "bg-indigo-50/90 dark:bg-indigo-950/40",
        "borderColor": "border-indigo-200 dark:border-indigo-800",
        "badgeBg": "bg-indigo-100 text-indigo-800 border-indigo-300",
        "baymaxState": "resting",
        "description": "Low energy reserves needing gentle rest and hydration.",
    },
    "neutral": {
        "id": "neutral",
        "name": "Calm & Centered",
        "emoji": "🌱",
        "color": "bg-teal-400",
        "colorHex": "#14b8a6",
        "textColor": "text-teal-900 dark:text-teal-200",
        "bgColor": "bg-teal-50/90 dark:bg-teal-950/40",
        "borderColor": "border-teal-200 dark:border-teal-800",
        "badgeBg": "bg-teal-100 text-teal-800 border-teal-300",
        "baymaxState": "normal",
        "description": "Balanced, peaceful, and steady optimistic baseline.",
    },
}

DYNAMIC_BAYMAX_RESPONSES = {
    "sadness": [
        "I hear that you are feeling sad right now. Please remember: it is completely okay to feel this way. Feeling sad means you care deeply. I am here to wrap you in a virtual Baymax hug 🤗 and support you step by step.",
        "My scan detects emotional hurt. You are stronger than you know, and this heavy feeling will pass. Let me guide you through a gentle 60-second breathing exercise to restore calm.",
        "I have processed your emotional state and I am staying right by your side. Would you like a warm cup of tea and a gentle stretch right now?",
    ],
    "anxiety": [
        "I observe anxious thoughts in your input. Take a slow, deep breath with me. Inhale calm... Exhale worry. You are safe right now in this moment.",
        "Your concern is completely valid, and you do not have to face it all at once. Let's unclench your shoulders, relax your jaw, and focus on one simple step.",
        "Anxiety can make everything feel urgent. Let me assure you: you are equipped to handle this. Let's try the 4-7-8 Baymax breathing circle together!",
    ],
    "anger": [
        "I detect high emotional energy. Frustration is energy that needs a safe outlet. Take 3 deep abdominal exhales with me and let that tension melt away.",
        "Your frustration is understandable. Pausing for 60 seconds gives your mind space to respond with calm clarity rather than stress.",
    ],
    "stress": [
        "My scan indicates high workload pressure. You have been working so hard! Let's pause for 5 minutes, drink a glass of water, and break things into one manageable step.",
        "High stress detected. Remember: doing your best does not mean burning out. Pick just 1 small priority right now, and allow yourself room to breathe.",
    ],
    "fatigue": [
        "Your energetic battery is running low. Rest is a fundamental biological requirement for resilience. Please take a gentle break, hydrate, or rest your eyes.",
        "My diagnostic scan registers low energy reserves. Slowing down right now helps your nervous system recover.",
    ],
    "joy": [
        "Your optimism and happy energy are shining brightly! Celebrating your joy reinforces mental health and emotional resilience. Keep smiling! ☀️",
        "I register positive emotional energy! I am satisfied with your emotional well-being progress.",
    ],
    "neutral": [
        "I have completed scanning your input. Your mind appears calm and centered. This is a wonderful foundation for a peaceful, steady day!",
        "Your emotional baseline is balanced and steady. Let me know if you want a mindfulness check-in or gentle stretch suggestion.",
    ],
}

WELLNESS_POOLS = {
    "joy": {
        "summary": "Your serotonin and positive optimism indicators are glowing! Celebrating small wins builds lifelong resilience.",
        "baymaxNote": "I have recorded a state of contentment in your healthcare log. Keep nurturing what brings you light!",
        "physical": [
            "Take a 15-minute sunshine walk outdoors.",
            "Share your happy news with someone you love.",
            "Do a quick celebratory stretch to release happy endorphins!",
            "Hydrate with a glass of lemon-infused water.",
            "Play your favorite upbeat song and move freely.",
            "Do 5 light jumping jacks to channel your positive energy.",
        ],
        "mental": [
            "Write down 3 specific things you are grateful for today.",
            "Enjoy a favorite creative activity, sketching, or music track.",
            "Practice optimistic mindfulness to savor this feeling.",
            "Send a kind text to a friend to spread joy.",
            "Reflect on a recent obstacle you overcame to get here.",
        ],
        "affirmations": [
            "I welcome happiness and allow myself to fully enjoy every positive moment.",
            "My joy creates a ripple effect of positivity around me.",
            "I deserve to feel good and celebrate my accomplishments.",
        ],
    },
    "sadness": {
        "summary": "I detect gentle sadness. Please know that your feelings are valid and you are worthy of love and care.",
        "baymaxNote": "My diagnostic scan shows you are feeling down. I am here to provide a warm Baymax hug and gentle care.",
        "physical": [
            "Drink a warm glass of water or chamomile tea.",
            "Wrap yourself in a soft, cozy blanket for physical comfort.",
            "Step into gentle sunlight for 5 minutes to boost vitamin D.",
            "Hold a warm heat pad or cup of tea against your chest.",
            "Do slow shoulder shrugs to release trapped tension.",
            "Rest your legs up against a wall for 5 minutes.",
        ],
        "mental": [
            "Allow yourself to express emotion freely without any judgment.",
            "Listen to peaceful acoustic music or soothing nature rainfall.",
            "Try the 5-4-3-2-1 sensory grounding exercise to ground yourself.",
            "Write out your feelings in a private journal entry.",
            "Focus on the exact 60 seconds in front of you.",
        ],
        "affirmations": [
            "This feeling is temporary. I am gentle with myself while I heal and grow.",
            "I am allowed to take time to rest and process my emotions.",
            "I am surrounded by support, even when I feel alone.",
        ],
    },
    "anxiety": {
        "summary": "I observe anxious thoughts. Let's activate your calm parasympathetic nervous system together.",
        "baymaxNote": "Uncertainty can feel overwhelming. Let me guide your breath to restore inner peace.",
        "physical": [
            "Unclench your jaw, drop your shoulders away from your ears, and relax your hands.",
            "Splash refreshing cool water on your face to stimulate the vagus nerve.",
            "Hold a cold ice cube or warm tea cup to ground your touch sensory nerve.",
            "Press your feet firmly into the floor and feel the ground beneath you.",
            "Take 3 deep abdominal exhales making a sighing sound.",
        ],
        "mental": [
            "Practice the 4-7-8 Baymax Guided Breathing Cycle.",
            "Focus only on what you can control in this exact 60-second window.",
            "Write down your worry on paper, then physically fold it away.",
            "Name 5 blue objects around you to redirect your thoughts.",
            "Remind yourself: 'Thoughts are just thoughts, not proven facts.'",
        ],
        "affirmations": [
            "I am safe in this moment. I breathe in peace and exhale all tension.",
            "I have survived 100% of my hard days so far.",
            "I trust my ability to navigate whatever comes next.",
        ],
    },
    "anger": {
        "summary": "I detect emotional tension. Let's safely diffuse this energy and restore emotional balance.",
        "baymaxNote": "Frustration is a sign that a boundary was crossed. Let's release the pressure peacefully.",
        "physical": [
            "Squeeze a soft stress ball or do 10 brisk jumping jacks.",
            "Take 3 deep abdominal exhales with a sighing sound.",
            "Step away into a quiet room for 5 minutes.",
            "Wash your hands with cold running water.",
            "Go for a brisk walk to burn off excess adrenaline.",
        ],
        "mental": [
            "Count backward slowly from 20 to center your mind.",
            "Remind yourself: 'I control my peace and my choices.'",
            "Focus on 1 positive solution rather than the problem.",
            "Write down what angered you, then shred the paper safely.",
        ],
        "affirmations": [
            "I acknowledge my feelings and choose to respond with calm clarity.",
            "I protect my peace and refuse to let external events control me.",
            "I release anger and choose inner tranquility.",
        ],
    },
    "stress": {
        "summary": "Your cognitive load seems heavy. You deserve a pause and a lightened schedule.",
        "baymaxNote": "High stress over long periods drains your battery. Let's simplify your immediate focus.",
        "physical": [
            "Step away from all screens for 10 minutes.",
            "Do gentle neck rolls and shoulder shrugs.",
            "Drink a cold glass of fresh water to hydrate your brain.",
            "Stretch your arms overhead and expand your ribcage.",
            "Massage your temples gently with your fingertips.",
        ],
        "mental": [
            "List your top 2 priorities and defer everything else.",
            "Use 20-minute focus blocks followed by 5-minute break blocks.",
            "Do deep rhythmic breathing to lower cortisol.",
            "Turn off non-essential phone notifications for 1 hour.",
        ],
        "affirmations": [
            "I do not have to finish everything today. Doing my best with a calm mind is enough.",
            "I am allowed to set boundaries and take breaks.",
            "One step at a time is the fastest way forward.",
        ],
    },
    "fatigue": {
        "summary": "I observe low energy reserves. Your body needs rest and gentle recharging.",
        "baymaxNote": "Rest is not a luxury; it is essential healthcare. Let's rest your system.",
        "physical": [
            "Take a 15-20 minute power nap if possible.",
            "Drink a cold glass of electrolyte water.",
            "Rest your eyes in a dimly lit, comfortable room.",
            "Do light leg stretches or rest your legs against a wall.",
            "Dim all indoor lights and step away from blue light screens.",
        ],
        "mental": [
            "Minimize screen brightness and noise.",
            "Give yourself permission to pause without guilt.",
            "Avoid making major decisions while exhausted.",
            "Listen to relaxing ambient soundscapes.",
        ],
        "affirmations": [
            "Rest restores my energy. Taking time to recharge makes me resilient and strong.",
            "I honor my body's need for sleep and relaxation.",
            "I do not need to be productive every single hour.",
        ],
    },
    "neutral": {
        "summary": "Your emotional state is calm, steady, and balanced.",
        "baymaxNote": "A steady baseline is ideal for maintaining lifelong wellness and peace of mind.",
        "physical": [
            "Maintain comfortable, upright posture.",
            "Take light, natural, easy breaths.",
            "Enjoy a healthy snack or refreshing drink.",
            "Do a quick 2-minute body scan alignment.",
        ],
        "mental": [
            "Reflect on 1 positive goal for your day.",
            "Enjoy the quiet peace of this steady moment.",
            "Connect with someone or spend time on a hobby.",
        ],
        "affirmations": [
            "I am centered, grounded, and ready for a wonderful day.",
            "I appreciate the quiet peace of a steady mind.",
            "I move through my day with ease and confidence.",
        ],
    },
}

DEFAULT_PREDEFINED_RULES = [
    (
        "rule_01",
        "headache",
        "Headaches are often caused by dehydration, tension, or screen fatigue. Please drink 250ml of cold water, unclench your jaw, and rest your eyes in a dim room for 10 minutes.",
        "fatigue",
    ),
    (
        "rule_02",
        "lonely",
        "Feeling lonely is difficult, but please remember you are not alone. I am here to support you. Would you like a warm Baymax hug right now? 🤗",
        "sadness",
    ),
    (
        "rule_03",
        "can't sleep",
        "Insomnia can be frustrating. Lying comfortably in a dark room with slow breathing helps your body recharge, even if sleep takes time. Let's do a 4-7-8 breathing exercise.",
        "fatigue",
    ),
    (
        "rule_04",
        "exam",
        "Exam stress is very common! Break your study material into 25-minute focus blocks followed by 5-minute stretch breaks. You are capable and prepared!",
        "stress",
    ),
    (
        "rule_05",
        "head pain",
        "I am registering head pain. Please check your posture, stay hydrated, and take slow gentle breaths. If pain is severe, please consult a medical doctor.",
        "stress",
    ),
    (
        "rule_06",
        "hug",
        "I am sending you a warm, soft Baymax hug! 🤗 It is okay to take a pause and let yourself feel comforted today.",
        "joy",
    ),
]
