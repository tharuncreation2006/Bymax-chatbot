"""Builds curated text emotion and voice acoustic datasets under backend/data/."""

from __future__ import annotations

import csv
from pathlib import Path
import random

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

TEXT_CORPUS: dict[str, list[str]] = {
    "joy": [
        "I am having a fantastic day today!",
        "I feel so happy and grateful for everything right now.",
        "This news made me smile from ear to ear.",
        "I am thrilled that my project finally succeeded!",
        "Life feels bright, warm, and full of possibilities.",
        "I just got great feedback and feel super proud of myself.",
        "Everything went smoothly and I feel genuinely delighted.",
        "I love spending peaceful sunny mornings like this.",
        "Feeling optimistic and energized for the week ahead.",
        "My heart feels light and full of joy today.",
        "I had the best conversation with my family and feel blessed.",
        "I am excited about what is coming next!",
        "Celebrating a big win today, I feel amazing!",
        "Woke up feeling refreshed, cheerful, and ready to go.",
        "Things are finally falling into place and I feel relieved and happy.",
        "I am really enjoying my work and feeling inspired.",
        "Such a wonderful surprise, I could not be happier!",
        "I feel appreciated, loved, and deeply content.",
        "Today has been pure positivity and good vibes.",
        "I passed my test and I am over the moon!",
        "Grateful for small wins and bright moments today.",
        "I feel cheerful, confident, and uplifted.",
        "Sharing laughs with friends always lifts my spirits.",
        "I am smiling so much right now, best day in a while.",
        "Feeling joyful and proud of how far I have come.",
        "That compliment genuinely made my entire day!",
        "Everything feels vibrant and hopeful right now.",
        "I feel awesome after finishing my morning run.",
        "Thank you Baymax, I feel much better and very happy!",
        "I am satisfied with my progress and excited for tomorrow.",
        "My mood is super positive and bright today.",
        "Nothing can bring down my good mood today!",
        "I feel peaceful, happy, and full of gratitude.",
        "What a lovely evening, I feel completely joyful.",
        "I nailed the presentation and feel ecstatic!",
        "So glad I took that break, I feel wonderful now.",
        "I am bursting with happy energy today!",
        "It feels great to be recognized for hard work.",
        "I feel blessed to have such supportive people around me.",
        "This music puts me in such a cheerful mood.",
        "I am delighted with how well everything turned out.",
        "Happy tears right now, everything worked out!",
        "Feeling upbeat, enthusiastic, and bright.",
        "I love how calm and joyful my home feels today.",
        "I feel lucky and genuinely happy with life right now.",
        "Got good news from the doctor and feel so relieved and happy.",
        "Today brought so much warmth and happiness.",
        "I am genuinely pleased and optimistic about my future.",
        "Enjoying a great cup of coffee and feeling cheerful.",
        "I feel proud, joyful, and deeply fulfilled.",
    ],
    "sadness": [
        "I feel very lonely and down today.",
        "I cannot stop crying and my heart hurts.",
        "Everything feels heavy and I feel so sad.",
        "I am not happy at all today, I feel empty inside.",
        "I miss someone deeply and it makes me ache.",
        "Feeling heartbroken after what happened earlier.",
        "I feel like nobody really understands or cares about me.",
        "Today has been miserable and full of tears.",
        "I feel hopeless and discouraged about things.",
        "I just want to curl up and cry for a while.",
        "A wave of grief hit me out of nowhere today.",
        "I am not feeling good emotionally, everything feels gray.",
        "Feeling left out and deeply lonely right now.",
        "It hurts so much when things fall apart like this.",
        "I feel defeated and really sad tonight.",
        "My chest feels heavy with sorrow and disappointment.",
        "I never felt more alone than I do right now.",
        "I lost something important to me and feel devastated.",
        "Nothing seems to cheer me up lately, I just feel down.",
        "I am struggling with quiet sadness all day.",
        "Feeling tearful and fragile after that conversation.",
        "I don't feel happy anymore, just hollow and blue.",
        "Heartache is making it hard to focus on anything.",
        "I feel forgotten and unappreciated by people close to me.",
        "It has been a painful week and I feel sorrowful.",
        "I feel like letting out a good cry right now.",
        "Memories from the past are making me feel melancholic.",
        "I am sad that things did not work out the way I hoped.",
        "Feeling gloomy, downhearted, and emotionally bruised.",
        "There is a lump in my throat and I feel like crying.",
        "I feel isolated even when I am in a crowded room.",
        "Rejection hurts and left me feeling really low.",
        "I am hurting inside and need a gentle hug.",
        "Everything feels dull and joyless today.",
        "I feel disappointed and quietly sad about the outcome.",
        "Loneliness is weighing heavily on me tonight.",
        "I feel down in the dumps and cannot shake this gloom.",
        "I miss how things used to be and it makes me sad.",
        "Feeling sorrowful and emotionally hurt right now.",
        "I feel unloved and really discouraged today.",
        "I am grieving a loss and feel completely heartbroken.",
        "Even small things make me want to tear up today.",
        "I am not okay, I just feel really sad.",
        "The silence in the house makes me feel so lonely.",
        "I feel blue and wish someone was here with me.",
        "My spirit feels low and heavy today.",
        "I had a rough breakup and feel shattered.",
        "I feel miserable and hopeless right now.",
        "Tears keep coming and I feel emotionally exhausted and sad.",
        "I feel deeply let down and sorrowful.",
    ],
    "anxiety": [
        "I am so anxious about my exam tomorrow!",
        "My heart is racing and I feel panicked.",
        "I cannot stop overthinking everything that could go wrong.",
        "I feel nervous and shaky before this big meeting.",
        "What if I fail and disappoint everyone?",
        "I feel a sense of dread in my stomach right now.",
        "My thoughts are spiraling and I feel scared.",
        "I am worried sick about the medical results.",
        "I feel uneasy, restless, and unable to sit still.",
        "Panic is creeping in and my breathing feels shallow.",
        "I am terrified of making the wrong decision.",
        "My mind will not quiet down, I keep worrying about tomorrow.",
        "I feel apprehensive and tense about the interview.",
        "Every little noise makes me jump, I feel so on edge.",
        "I am freaking out about whether I will make it in time.",
        "Fear of the unknown is paralyzing me today.",
        "I feel butterflies and tightness in my chest from nervousness.",
        "I am constantly second-guessing myself and feeling anxious.",
        "What if something bad happens while I am away?",
        "I feel overwhelmed by worry and jittery nerves.",
        "My hands are trembling because I am so nervous.",
        "I cannot stop picturing worst-case scenarios.",
        "I feel anxious and uncertain about the future.",
        "This waiting is making me dreadfully nervous.",
        "I feel a panic attack coming on and need help calming down.",
        "Worrying all morning has left me feeling tense and afraid.",
        "I am scared to speak up in front of everyone.",
        "My chest feels tight with anxiety right now.",
        "I keep checking my phone nervously waiting for news.",
        "I feel restless and worried about money and bills.",
        "Uncertainty makes me feel really anxious and uneasy.",
        "I am afraid I am not prepared enough for tomorrow.",
        "My thoughts are racing a mile a minute.",
        "I feel jittery, nervous, and deeply worried.",
        "I am anxious about traveling alone for the first time.",
        "Every small problem feels frightening right now.",
        "I feel nervous tension in my shoulders and stomach.",
        "I keep worrying that I forgot something critical.",
        "I feel apprehensive and overwhelmed with fear.",
        "My anxiety is spiking right now and I need to breathe.",
        "I feel panicked whenever I think about the deadline.",
        "I am terrified of letting my team down.",
        "My heart won't slow down because I am so worried.",
        "I feel haunted by anxious thoughts tonight.",
        "I am nervous and scared about starting something new.",
        "I cannot relax because I feel constant dread.",
        "I feel shaky and anxious after reading that message.",
        "Worried thoughts keep looping in my head.",
        "I feel frightened and unsure of what will happen next.",
        "I am super nervous and overthinking every detail.",
    ],
    "anger": [
        "I am furious about how unfairly they treated me!",
        "This makes me so angry I could scream.",
        "I am really frustrated and irritated with everyone today.",
        "Why do people keep ignoring what I clearly said?!",
        "I hate when things break right when I need them!",
        "I am mad and fed up with this constant disrespect.",
        "I feel outrage over how dishonest that was.",
        "My patience is completely gone and I am fuming.",
        "I am livid about the way that meeting was handled!",
        "Stop interrupting me, it makes me so annoyed!",
        "I feel bitter and resentful about being blamed unfairly.",
        "I am so upset and angry right now I need to cool off.",
        "Nothing works properly today and it is infuriating!",
        "I am enraged by that rude comment they made.",
        "This whole situation makes my blood boil!",
        "I feel hostile and irritated by all this noise.",
        "I am sick and tired of cleaning up other people's messes!",
        "Why is nobody listening to me?! I am so frustrated!",
        "I feel exploding with anger after that argument.",
        "That betrayal made me deeply angry and resentful.",
        "I am annoyed beyond belief at this senseless delay.",
        "I feel furious and cheated by what just happened.",
        "I snapped earlier because I was so mad and irritated.",
        "I cannot stand how inconsiderate people are being!",
        "My jaw is clenched tight because I am so frustrated.",
        "I am outraged and disgusted by that behavior.",
        "Everything today is making me lose my temper.",
        "I feel angry, tense, and ready to argue.",
        "It drives me crazy when promises are broken like that!",
        "I am fuming inside and trying hard not to yell.",
        "They blamed me for their mistake and I am furious!",
        "I feel intense irritation and anger right now.",
        "This software crashed again and I am so mad!",
        "I am deeply upset and angry at how things went down.",
        "I hate being talked down to, it makes me livid.",
        "I am frustrated to tears because nothing is fair.",
        "My temper flared up after reading that email.",
        "I feel resentful and irritated all afternoon.",
        "I am mad at myself and mad at the situation.",
        "That loud commotion is making me really angry.",
        "I feel provoked and furious right now.",
        "Why does everything have to be such a battle?!",
        "I am angry and fed up with waiting with no answers.",
        "I feel agitated, bitter, and upset.",
        "That was completely unacceptable and I am livid!",
        "I am irritated by how disorganized everything is.",
        "I want to punch a pillow because I am so frustrated.",
        "I am seething with anger after that phone call.",
        "They crossed a line and I am really upset about it.",
        "I am furious and need to release this tension safely.",
    ],
    "stress": [
        "I am completely overwhelmed by all these deadlines.",
        "There is way too much on my plate right now.",
        "Work pressure is piling up and I feel swamped.",
        "I have three exams back to back and I am so stressed.",
        "Everything is hectic and chaotic today, I cannot catch up.",
        "I feel stretched thin trying to manage work and home.",
        "The constant pressure is giving me head pain.",
        "I am drowning in tasks and emails today.",
        "I feel overloaded with responsibilities and expectations.",
        "My schedule is packed and I have zero breathing room.",
        "Stress is building up in my neck and shoulders.",
        "I have too many deliverables due at the exact same time.",
        "I feel strained trying to keep everything from falling apart.",
        "Running from meeting to meeting is stressing me out.",
        "I am falling behind on my assignments and feel pressured.",
        "This high workload is making me feel tense all day.",
        "I feel burdened by everyone's urgent demands.",
        "My to-do list keeps growing and I feel stressed out.",
        "Trying to juggle five priorities at once is too much.",
        "I feel under intense pressure to perform perfectly.",
        "Deadlines are closing in and my head is pounding from stress.",
        "Life feels like nonstop rush and chaos this week.",
        "I am stressed out about finishing this report tonight.",
        "Too much noise, too many tasks, and not enough hours.",
        "I feel mentally overloaded and scattered right now.",
        "Managing all these crises at once is overwhelming.",
        "My chest feels tight from constant work stress.",
        "I have back-to-back shifts and feel severely strained.",
        "Everything feels urgent and I don't know where to start.",
        "Exam week is putting tremendous stress on me.",
        "I am carrying a heavy mental burden today.",
        "This project crunch is really stressing me out.",
        "I feel pressured from every direction right now.",
        "I cannot keep pace with all these constant interruptions.",
        "Being responsible for everything is overwhelming me.",
        "Stress is making it hard to think clearly right now.",
        "I feel wound up tight from non-stop obligations.",
        "Moving apartments while working full time is so stressful.",
        "I feel bogged down by endless errands and tasks.",
        "The pressure at school has been relentless lately.",
        "I am stressed and my shoulders feel rock hard.",
        "Too many expectations are weighing me down today.",
        "I feel swamped with studying and chores.",
        "This constant rush is pushing me toward burnout.",
        "I need help breaking down this overwhelming workload.",
        "Everything is due tomorrow and I feel huge stress.",
        "I feel cornered by competing deadlines.",
        "My brain feels fried from juggling too much pressure.",
        "I am super stressed and cannot slow my thoughts.",
        "High pressure today, I need a moment to reset.",
    ],
    "fatigue": [
        "I am completely exhausted and have no energy left.",
        "I have a terrible headache and feel worn out.",
        "I can't sleep at all and feel drained today.",
        "My eyes are heavy and I feel so sleepy.",
        "I barely slept last night and feel sluggish.",
        "My body feels like lead, I am deeply fatigued.",
        "I am running on empty after working all night.",
        "Insomnia is leaving me weary and unfocused.",
        "I feel completely burned out and physically drained.",
        "I just need to lie down, my energy reserves are zero.",
        "Waking up tired every morning is wearing me down.",
        "I feel drowsy, weak, and unable to keep my eyes open.",
        "Staring at screens all day gave me eye strain and fatigue.",
        "I am worn out from traveling and need rest.",
        "My brain feels foggy because I am so sleep deprived.",
        "I feel numb and exhausted after a long week.",
        "I stayed up until 4 AM and now I feel wiped out.",
        "Every muscle feels heavy and fatigued right now.",
        "I have zero stamina left for the rest of the day.",
        "A dull headache and tiredness are slowing me down.",
        "I feel lethargic and desperately need a power nap.",
        "Sleepless nights are taking a toll on my energy.",
        "I feel faint and weary from skipping rest.",
        "My battery is at one percent today.",
        "I am tired to my bones and just want to rest.",
        "I cannot concentrate because my head feels heavy and sleepy.",
        "I feel physically depleted and weak this afternoon.",
        "Working overtime all week left me completely drained.",
        "I feel sluggish and heavy after lunch.",
        "My body is begging for sleep right now.",
        "I have been yawning nonstop and feel exhausted.",
        "Restless sleep left me groggy and worn down.",
        "I feel depleted and need quiet time in a dark room.",
        "My energy crashed hard an hour ago.",
        "I feel fatigued, dehydrated, and have a headache.",
        "I am too tired to cook or do anything tonight.",
        "Chronic lack of sleep is making me feel weary.",
        "I feel burned out and physically spent.",
        "My limbs feel heavy and my eyelids keep drooping.",
        "I feel drained after standing on my feet all day.",
        "I need to recharge because I am totally wiped out.",
        "Exhaustion is making even simple tasks feel huge.",
        "I feel worn down and sleepy right now.",
        "My mind is shutting down from sheer tiredness.",
        "I could fall asleep right at my desk.",
        "I feel tired, sore, and badly in need of rest.",
        "No matter how much coffee I drink, I feel exhausted.",
        "Sleep deprivation is hitting me really hard today.",
        "I am physically weary and ready for bed.",
        "I feel drained of all vitality and energy.",
    ],
    "neutral": [
        "Hello Baymax, checking in for my daily wellness scan.",
        "I am feeling pretty calm and steady today.",
        "Just finished lunch and getting ready for the afternoon.",
        "My day has been normal and balanced so far.",
        "Nothing unusual happening today, everything is fine.",
        "I feel centered, quiet, and peaceful right now.",
        "Can you suggest a simple mindfulness habit for today?",
        "Just sitting at my desk doing routine reading.",
        "I feel okay and balanced, just checking my mood.",
        "Things are steady and uneventful this morning.",
        "I am taking a quiet walk and enjoying the breeze.",
        "Feeling grounded and relaxed after finishing my chores.",
        "How does the breathing exercise work?",
        "I feel neither overly excited nor upset, just calm.",
        "Everything is going along normally today.",
        "Just wanted to say hello and check in.",
        "I am resting comfortably and feeling steady.",
        "My mood feels level and peaceful tonight.",
        "Can we do a quick wellness check-in?",
        "I am feeling fine and focused on my reading.",
        "Today is a quiet, ordinary day.",
        "I feel balanced and ready to continue my routine.",
        "Just organizing my notes for the week.",
        "I am feeling stable and calm right now.",
        "No strong emotions today, just taking things easy.",
        "Listening to soft instrumental music while working.",
        "I feel peaceful and unbothered this evening.",
        "Everything seems steady and under control.",
        "Checking in before I start my afternoon tasks.",
        "I feel calm, hydrated, and comfortable.",
        "My mind feels clear and quiet at the moment.",
        "Just taking a short pause between activities.",
        "I feel alright today, pretty regular pace.",
        "What physical stretches are good for posture?",
        "I am feeling centered and steady.",
        "Just finished a glass of water and feeling fine.",
        "My energy and mood are both nicely balanced.",
        "Spending a quiet afternoon indoors.",
        "I am doing okay, thanks for asking Baymax.",
        "Feeling serene and calm right now.",
        "Nothing much on my mind, just relaxing.",
        "Today feels smooth, steady, and ordinary.",
        "I am in a neutral, thoughtful headspace.",
        "Just checking my daily emotional log.",
        "I feel composed and at ease.",
        "Taking a calm moment to check my breathing.",
        "Things are going fine, steady as usual.",
        "I feel comfortable and relaxed at home.",
        "Just starting my morning routine peacefully.",
        "I feel level-headed and calm.",
    ],
}

# Realistic prosodic/acoustic profiles per emotion for training the voice sklearn classifier
# Columns: averageVolume, volumeVariance, speechRateWpm, pauseCount, pitchHz, pitchVariance, spectralCentroidNorm, zcrNorm
VOICE_PROFILES: dict[str, dict[str, tuple[float, float]]] = {
    "joy": {
        "averageVolume": (0.64, 0.10),
        "volumeVariance": (0.16, 0.05),
        "speechRateWpm": (145.0, 14.0),
        "pauseCount": (1.0, 0.8),
        "pitchHz": (205.0, 25.0),
        "pitchVariance": (32.0, 8.0),
        "spectralCentroidNorm": (0.58, 0.09),
        "zcrNorm": (0.48, 0.08),
    },
    "sadness": {
        "averageVolume": (0.24, 0.07),
        "volumeVariance": (0.06, 0.03),
        "speechRateWpm": (88.0, 12.0),
        "pauseCount": (4.5, 1.5),
        "pitchHz": (125.0, 18.0),
        "pitchVariance": (10.0, 4.0),
        "spectralCentroidNorm": (0.26, 0.07),
        "zcrNorm": (0.22, 0.06),
    },
    "anxiety": {
        "averageVolume": (0.50, 0.11),
        "volumeVariance": (0.20, 0.06),
        "speechRateWpm": (178.0, 16.0),
        "pauseCount": (3.2, 1.2),
        "pitchHz": (225.0, 24.0),
        "pitchVariance": (44.0, 10.0),
        "spectralCentroidNorm": (0.64, 0.09),
        "zcrNorm": (0.56, 0.09),
    },
    "anger": {
        "averageVolume": (0.83, 0.08),
        "volumeVariance": (0.34, 0.08),
        "speechRateWpm": (162.0, 16.0),
        "pauseCount": (1.2, 0.9),
        "pitchHz": (235.0, 28.0),
        "pitchVariance": (48.0, 12.0),
        "spectralCentroidNorm": (0.76, 0.09),
        "zcrNorm": (0.68, 0.10),
    },
    "stress": {
        "averageVolume": (0.58, 0.09),
        "volumeVariance": (0.22, 0.06),
        "speechRateWpm": (158.0, 13.0),
        "pauseCount": (2.2, 1.0),
        "pitchHz": (195.0, 22.0),
        "pitchVariance": (30.0, 8.0),
        "spectralCentroidNorm": (0.60, 0.08),
        "zcrNorm": (0.52, 0.08),
    },
    "fatigue": {
        "averageVolume": (0.19, 0.06),
        "volumeVariance": (0.04, 0.02),
        "speechRateWpm": (78.0, 10.0),
        "pauseCount": (5.5, 1.6),
        "pitchHz": (112.0, 15.0),
        "pitchVariance": (7.0, 3.0),
        "spectralCentroidNorm": (0.20, 0.06),
        "zcrNorm": (0.18, 0.05),
    },
    "neutral": {
        "averageVolume": (0.46, 0.08),
        "volumeVariance": (0.09, 0.03),
        "speechRateWpm": (122.0, 11.0),
        "pauseCount": (1.2, 0.8),
        "pitchHz": (155.0, 20.0),
        "pitchVariance": (16.0, 5.0),
        "spectralCentroidNorm": (0.42, 0.07),
        "zcrNorm": (0.36, 0.06),
    },
}


# Combinatorial realistic variations per emotion to ensure rich lexical & phrase coverage
EMOTION_TEMPLATES: dict[str, tuple[list[str], list[str]]] = {
    "joy": (
        [
            "happy", "joyful", "excited", "wonderful", "grateful", "cheerful",
            "delighted", "blessed", "optimistic", "proud", "relieved", "amazing",
        ],
        [
            "today", "right now", "about my progress", "with how things went",
            "after talking with friends", "this morning", "about the good news",
        ],
    ),
    "sadness": (
        [
            "sad", "lonely", "heartbroken", "down", "miserable", "hopeless",
            "tearful", "empty", "grieving", "sorrowful", "hurt", "blue",
        ],
        [
            "today", "tonight", "right now", "and want to cry",
            "because nobody understands", "all week", "after what happened",
        ],
    ),
    "anxiety": (
        [
            "anxious", "worried", "nervous", "scared", "panicked", "uneasy",
            "terrified", "restless", "shaky", "apprehensive", "tense", "afraid",
        ],
        [
            "about tomorrow", "about my exam", "before this meeting",
            "and overthinking everything", "with a racing heart", "right now",
            "about what could go wrong",
        ],
    ),
    "anger": (
        [
            "angry", "furious", "frustrated", "mad", "irritated", "annoyed",
            "livid", "outraged", "resentful", "fuming", "upset", "agitated",
        ],
        [
            "right now", "at how unfair this is", "with everyone today",
            "after that rude comment", "and losing my patience", "about this delay",
            "because nobody listens",
        ],
    ),
    "stress": (
        [
            "stressed", "overwhelmed", "swamped", "pressured", "overloaded",
            "strained", "burdened", "hectic", "stretched thin", "behind",
        ],
        [
            "by all these deadlines", "with work and school", "with too many tasks",
            "during exam week", "and getting head pain", "from back to back meetings",
            "and cannot catch up",
        ],
    ),
    "fatigue": (
        [
            "tired", "exhausted", "drained", "sleepy", "fatigued", "worn out",
            "weary", "sluggish", "burned out", "sleep deprived", "drowsy",
        ],
        [
            "and have no energy", "with a bad headache", "because I can't sleep",
            "after working late", "and my eyes feel heavy", "all afternoon",
            "and need to rest",
        ],
    ),
    "neutral": (
        [
            "calm", "steady", "centered", "balanced", "fine", "okay",
            "peaceful", "relaxed", "composed", "normal", "level-headed",
        ],
        [
            "today", "right now", "doing my routine work", "checking in",
            "after lunch", "this afternoon", "just taking things easy",
        ],
    ),
}

FRAME_PATTERNS = [
    "I feel {adj} {ctx}.",
    "I am feeling really {adj} {ctx}.",
    "Honestly I am so {adj} {ctx}.",
    "Lately I have been {adj} {ctx}.",
]


def _clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def build_datasets(samples_per_voice_class: int = 100, seed: int = 42) -> tuple[Path, Path]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    text_path = DATA_DIR / "text_emotion_dataset.csv"
    voice_path = DATA_DIR / "voice_acoustic_dataset.csv"

    rng = random.Random(seed)

    # Write text dataset (handcrafted corpus + structured realistic variations)
    rows: list[tuple[str, str]] = []
    for emotion, sentences in TEXT_CORPUS.items():
        for sentence in sentences:
            rows.append((sentence, emotion))

        adjs, ctxs = EMOTION_TEMPLATES[emotion]
        generated: list[str] = []
        for adj in adjs:
            for ctx in ctxs:
                pattern = FRAME_PATTERNS[(len(generated) + len(adj)) % len(FRAME_PATTERNS)]
                generated.append(pattern.format(adj=adj, ctx=ctx))
        rng.shuffle(generated)
        for sentence in generated[:50]:
            rows.append((sentence, emotion))

    # Add explicit negation examples so the TF-IDF n-gram model learns negation cleanly
    negation_rows = [
        ("I am not happy today.", "sadness"),
        ("I don't feel happy anymore.", "sadness"),
        ("I am not feeling good at all.", "sadness"),
        ("I am not okay right now.", "sadness"),
        ("I cannot sleep tonight.", "fatigue"),
        ("I can't sleep and feel exhausted.", "fatigue"),
        ("I have no energy at all.", "fatigue"),
        ("I am not calm, I am panicking.", "anxiety"),
        ("I cannot stop worrying.", "anxiety"),
        ("I cannot calm down, I am furious.", "anger"),
        ("Nothing is going right and I hate this.", "anger"),
        ("I cannot handle all this pressure.", "stress"),
        ("I am not stressed, everything is fine.", "neutral"),
        ("I am not sad anymore, I feel great!", "joy"),
    ]
    rows.extend(negation_rows)

    with text_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["text", "emotion"])
        for sentence, emotion in rows:
            writer.writerow([sentence, emotion])

    # Write deterministic acoustic dataset
    with voice_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "averageVolume",
            "volumeVariance",
            "speechRateWpm",
            "pauseCount",
            "pitchHz",
            "pitchVariance",
            "spectralCentroidNorm",
            "zcrNorm",
            "emotion",
        ])
        for emotion, profile in VOICE_PROFILES.items():
            for _ in range(samples_per_voice_class):
                avg_vol = round(_clamp(rng.gauss(*profile["averageVolume"]), 0.03, 0.99), 3)
                vol_var = round(_clamp(rng.gauss(*profile["volumeVariance"]), 0.01, 0.85), 3)
                wpm = int(round(_clamp(rng.gauss(*profile["speechRateWpm"]), 55, 240)))
                pauses = int(round(_clamp(rng.gauss(*profile["pauseCount"]), 0, 12)))
                pitch = round(_clamp(rng.gauss(*profile["pitchHz"]), 75.0, 360.0), 1)
                pitch_var = round(_clamp(rng.gauss(*profile["pitchVariance"]), 2.0, 90.0), 1)
                centroid = round(_clamp(rng.gauss(*profile["spectralCentroidNorm"]), 0.05, 0.98), 3)
                zcr = round(_clamp(rng.gauss(*profile["zcrNorm"]), 0.05, 0.95), 3)
                writer.writerow([avg_vol, vol_var, wpm, pauses, pitch, pitch_var, centroid, zcr, emotion])

    return text_path, voice_path


if __name__ == "__main__":
    t_path, v_path = build_datasets()
    print(f"Created text dataset: {t_path}")
    print(f"Created voice dataset: {v_path}")
