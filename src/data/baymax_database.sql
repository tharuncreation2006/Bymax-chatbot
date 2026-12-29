-- ====================================================================
-- BAYMAX AI EMOTION & HEALTHCARE COMPANION DATABASE SCHEMA
-- Compatible with PostgreSQL, MySQL, and SQLite databases
-- ====================================================================

-- 1. EMOTION CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS emotion_categories (
    emotion_id VARCHAR(50) PRIMARY KEY,
    emotion_name VARCHAR(100) NOT NULL,
    emoji VARCHAR(10) NOT NULL,
    color_hex VARCHAR(20) NOT NULL,
    description TEXT NOT NULL
);

-- Insert Default Emotion Categories
INSERT INTO emotion_categories (emotion_id, emotion_name, emoji, color_hex, description) VALUES
('joy', 'Happy & Joyful', '☀️', '#f59e0b', 'High positive energy, satisfaction, and bright optimism.'),
('sadness', 'Sad & Heartfelt', '🌧️', '#0ea5e9', 'Gentle sadness or heartache needing warm care.'),
('anxiety', 'Anxious & Worried', '🌤️', '#f97316', 'Apprehension or racing thoughts needing calm breath.'),
('anger', 'Frustrated & Upset', '🔥', '#f43f5e', 'Emotional tension needing a peaceful cooling pause.'),
('stress', 'Stressed & Overwhelmed', '⚡', '#a855f7', 'High workload pressure needing light task breakdown.'),
('fatigue', 'Exhausted & Tired', '🌙', '#6366f1', 'Low energy reserves needing gentle rest and hydration.'),
('neutral', 'Calm & Centered', '🌱', '#14b8a6', 'Balanced, peaceful, and steady optimistic baseline.')
ON CONFLICT (emotion_id) DO NOTHING;

-- 2. USER PROFILES TABLE
CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(100) PRIMARY KEY,
    username VARCHAR(100) NOT NULL DEFAULT 'Patient',
    tts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert Default User Profile
INSERT INTO users (user_id, username, tts_enabled) VALUES
('usr_default_01', 'Default Patient', TRUE)
ON CONFLICT (user_id) DO NOTHING;

-- 3. PREDEFINED INPUT-TO-OUTPUT MAPPINGS DATABASE TABLE
CREATE TABLE IF NOT EXISTS predefined_rules (
    rule_id VARCHAR(100) PRIMARY KEY,
    keyword_trigger VARCHAR(150) NOT NULL,
    baymax_response TEXT NOT NULL,
    emotion_id VARCHAR(50) REFERENCES emotion_categories(emotion_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert Default Predefined Rules
INSERT INTO predefined_rules (rule_id, keyword_trigger, baymax_response, emotion_id) VALUES
('rule_01', 'headache', 'Headaches are often caused by dehydration, tension, or screen fatigue. Please drink 250ml of cold water, unclench your jaw, and rest your eyes in a dim room for 10 minutes.', 'fatigue'),
('rule_02', 'lonely', 'Feeling lonely is difficult, but please remember you are not alone. I am here to support you. Would you like a warm Baymax hug right now? 🤗', 'sadness'),
('rule_03', 'can''t sleep', 'Insomnia can be frustrating. Lying comfortably in a dark room with slow breathing helps your body recharge, even if sleep takes time. Let''s do a 4-7-8 breathing exercise.', 'fatigue'),
('rule_04', 'exam', 'Exam stress is very common! Break your study material into 25-minute focus blocks followed by 5-minute stretch breaks. You are capable and prepared!', 'stress'),
('rule_05', 'head pain', 'I am registering head pain. Please check your posture, stay hydrated, and take slow gentle breaths. If pain is severe, please consult a medical doctor.', 'stress'),
('rule_06', 'hug', 'I am sending you a warm, soft Baymax hug! 🤗 It is okay to take a pause and let yourself feel comforted today.', 'joy')
ON CONFLICT (rule_id) DO NOTHING;

-- 4. MOOD DIAGNOSTIC SCANS TABLE
CREATE TABLE IF NOT EXISTS mood_scans (
    scan_id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) REFERENCES users(user_id),
    user_input TEXT NOT NULL,
    emotion_id VARCHAR(50) REFERENCES emotion_categories(emotion_id),
    confidence_pct INT NOT NULL CHECK (confidence_pct BETWEEN 0 AND 100),
    distress_rating INT NOT NULL CHECK (distress_rating BETWEEN 1 AND 10),
    is_voice_scan BOOLEAN NOT NULL DEFAULT FALSE,
    acoustic_volume NUMERIC(4,2),
    speech_wpm INT,
    scan_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. CHAT MESSAGES HISTORY TABLE
CREATE TABLE IF NOT EXISTS chat_messages (
    message_id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) REFERENCES users(user_id),
    sender VARCHAR(20) NOT NULL CHECK (sender IN ('user', 'baymax')),
    message_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. WELLNESS SUGGESTIONS DATABASE TABLE
CREATE TABLE IF NOT EXISTS wellness_suggestions (
    suggestion_id SERIAL PRIMARY KEY,
    emotion_id VARCHAR(50) REFERENCES emotion_categories(emotion_id),
    tip_category VARCHAR(20) NOT NULL CHECK (tip_category IN ('physical', 'mental', 'affirmation')),
    tip_content TEXT NOT NULL
);

-- Insert Default Wellness Suggestions
INSERT INTO wellness_suggestions (emotion_id, tip_category, tip_content) VALUES
('joy', 'physical', 'Take a 15-minute sunshine walk outdoors.'),
('joy', 'mental', 'Write down 3 things you are grateful for today.'),
('joy', 'affirmation', 'I welcome happiness and allow myself to fully enjoy every positive moment.'),
('sadness', 'physical', 'Drink a warm glass of water or chamomile tea.'),
('sadness', 'mental', 'Try the 5-4-3-2-1 sensory grounding exercise.'),
('sadness', 'affirmation', 'This feeling is temporary. I am gentle with myself while I heal.'),
('anxiety', 'physical', 'Unclench your jaw, drop your shoulders away from your ears, and relax your hands.'),
('anxiety', 'mental', 'Practice the 4-7-8 Baymax Guided Breathing Cycle.'),
('anxiety', 'affirmation', 'I am safe in this moment. I breathe in peace and exhale all tension.'),
('stress', 'physical', 'Step away from all screens for 10 minutes.'),
('stress', 'mental', 'List your top 2 priorities and defer everything else.'),
('stress', 'affirmation', 'Doing my best with a calm mind is enough.');

-- INDEXES FOR FAST QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_predefined_rules_keyword ON predefined_rules(keyword_trigger);
CREATE INDEX IF NOT EXISTS idx_mood_scans_user ON mood_scans(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user ON chat_messages(user_id);
