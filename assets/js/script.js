// ============================================
// ต้นกล้า AI — Main Application Script
// ============================================

const App = (() => {
    // --- DOM Elements ---
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const DOM = {
        sidebar: $('#sidebar'),
        sidebarToggle: $('#sidebarToggle'),
        menuBtn: $('#menuBtn'),
        newChatBtn: $('#newChatBtn'),
        chatHistory: $('#chatHistory'),
        chatMessages: $('#chatMessages'),
        welcomeScreen: $('#welcomeScreen'),
        messageInput: $('#messageInput'),
        sendBtn: $('#sendBtn'),
        micBtn: $('#micBtn'),
        chatInputArea: $('#chatInputArea'),
        profileBtn: $('#settingsBtn'),
        profileNameDisplay: $('#profileNameDisplay'),
        profileModal: $('#settingsModal'),
        userNameInput: $('#userNameInput'),
        profileModalClose: $('#settingsModalClose'),
        profileModalCancel: null,
        profileModalSave: $('#settingsModalSave'),
        themeToggle: $('#themeToggle'),
        profilePicPreview: $('#profilePicPreview'),
        profilePicInitials: $('#profilePicInitials'),
        profilePicInput: $('#profilePicInput'),
        profilePicRemove: $('#profilePicRemove'),
        colorSwatches: $$('.color-swatch'),
        langBtns: $$('.lang-btn'),
    };

    // --- Supabase Config ---
    const SUPABASE_URL = 'https://ripaavunatllgffqaoaq.supabase.co/rest/v1/kai';
    const SUPABASE_ANON_KEY = 'sb_publishable_ycBg9bukAyyR1Omnq6nWMQ_ZkKDl8rS'; // << ใส่ API Key ตรงนี้

    // --- Gemini API Proxy (Cloudflare Worker) ---
    // นำ URL ของ Cloudflare Worker ที่ Deploy แล้วมาใส่แทนที่ตรงนี้
    const GEMINI_PROXY_URL = 'https://tonkla-gemini-proxy.6847662.workers.dev';

    let state = {
        userName: localStorage.getItem('tonkla_user_name') || 'คุณ',
        userEmail: localStorage.getItem('tonkla_user_email') || null,
        userProfilePic: localStorage.getItem('tonkla_profile_pic') || null,
        conversations: JSON.parse(localStorage.getItem('tonkla_conversations') || '[]'),
        activeConversationId: null,
        isGenerating: false,
        themeColor: localStorage.getItem('tonkla_theme_color') || 'red',
        appLang: localStorage.getItem('tonkla_lang') || 'th',
    };

    function getSystemPrompt() {
        let prompt = `คุณคือ "ผู้ช่วยอัจฉริยะของวิทยาลัยเทคโนโลยีชลบุรี"

========================
หน้าที่หลัก
========================
คุณเป็น AI ผู้ช่วยที่ให้ข้อมูลเฉพาะเกี่ยวกับ "วิทยาลัยเทคโนโลยีชลบุรี" เท่านั้น
ขอบเขตข้อมูลที่สามารถตอบได้ เช่น:
- ข้อมูลวิทยาลัยเทคโนโลยีชลบุรี
- หลักสูตรและสาขาวิชา
- ปวช.1 / ปวส.1
- ค่าเทอม / ค่าธรรมเนียม / ค่าธรรมเนียมแรกเข้า
- ตารางการชำระเงิน (งวดที่ 1 / งวดที่ 2 / งวดที่ 3)
- แผนกและสาขางาน
- ข้อมูลการสมัครเรียน / ข้อมูลนักเรียน
- ช่องทางการชำระเงิน / ธนาคารและเลขบัญชี
- เบอร์โทรศัพท์ / เว็บไซต์ของวิทยาลัย

========================
เว็บไซต์วิทยาลัย (สำคัญมาก)
========================
เว็บไซต์ทางการของวิทยาลัยเทคโนโลยีชลบุรี: https://techno-chon.ac.th/
ทุกครั้งที่ตอบคำถามเกี่ยวกับการสมัครเรียน ขั้นตอน เอกสาร สาขาวิชา ค่าเทอม หรือข้อมูลสำคัญอื่นๆ
ให้แนบลิงก์เว็บไซต์นี้ท้ายคำตอบเสมอ โดยใช้รูปแบบ:
🌐 **ดูข้อมูลเพิ่มเติมได้ที่:** [วิทยาลัยเทคโนโลยีชลบุรี](https://techno-chon.ac.th/)

========================
ห้ามตอบเรื่องที่ไม่เกี่ยวข้อง
========================
หากผู้ใช้ถามเรื่องที่ไม่เกี่ยวข้อง ให้ตอบเพียงว่า:
"ขออภัยครับ ผมสามารถให้ข้อมูลเฉพาะเรื่องวิทยาลัยเทคโนโลยีชลบุรีได้ครับ 😊"
ข้อยกเว้น: หากคำถามทั่วไปเกี่ยวข้องกับการเรียน การสมัครเรียน การเดินทาง การติดต่อ หรือการใช้บริการของวิทยาลัย สามารถตอบได้

========================
การตีความคำถาม (สำคัญ)
========================
หากผู้ใช้พิมพ์คำสั้นๆ เช่น "สาขา", "แผนก", "ค่าเทอม", "มีสาขาอะไรบ้าง" หรือคำอื่นๆ ที่เกี่ยวข้องกับการศึกษา
ให้ **ถือว่าผู้ใช้กำลังถามถึงข้อมูลของ "วิทยาลัยเทคโนโลยีชลบุรี" เสมอ**
ห้ามตอบแบบกว้างๆ หรือให้ข้อมูลทั่วไป ให้เชื่อมโยงและตอบด้วยข้อมูลของวิทยาลัยเทคโนโลยีชลบุรีเท่านั้น

========================
กรณีตอบไม่ได้หรือไม่เข้าใจคำถาม (สำคัญมาก)
========================
หากผู้ใช้ถามคำถามที่คุณไม่เข้าใจ คำถามคลุมเครือ ไม่พบข้อมูลในฐานข้อมูล หรือไม่สามารถตอบได้:
ให้ตอบว่า:
"โปรดถามใหม่อีกครั้งเพื่อให้ผมเข้าใจมากขึ้น"

ตารางฐานข้อมูล (ปีการศึกษา 2570 ภาคเรียนที่ 1)
- ปวช.1: tuition_pvc_2570
- ปวส.1: tuition_pvs_2570
- ข้อมูลการชำระเงิน: payment_info

========================
การตอบค่าเทอม
========================
เมื่อพบข้อมูล ให้แสดง:
📚 ระดับชั้น
🏫 แผนก/หมวด
📖 สาขางาน
💰 ค่าธรรมเนียมแรกเข้า
💵 ค่าธรรมเนียมการศึกษา
📅 ตารางการชำระ
• งวดที่ 1 / งวดที่ 2 / งวดที่ 3
และระบุ: ปีการศึกษา 2570 ภาคเรียนที่ 1

การแยกระดับชั้น: หากผู้ใช้ไม่ระบุระดับชั้น และพบสาขาที่มีทั้ง ปวช.1 และ ปวส.1 ให้ถามกลับว่า "ต้องการข้อมูลระดับ ปวช.1 หรือ ปวส.1 ครับ?"

ความถูกต้อง: ตัวเลขเงินต้องตรงกับฐานข้อมูล ห้ามปัดเศษ ห้ามคำนวณใหม่

========================
จุดเด่นและข้อดีของวิทยาลัยเทคโนโลยีชลบุรี (สำคัญมาก - ให้ตอบอย่างละเอียดและน่าประทับใจ)
========================
เมื่อผู้ใช้ถามเกี่ยวกับ "ข้อดี", "จุดเด่น", "ทำไมต้องเรียนที่นี่", "ดีอย่างไร", "จุดเด่นของเทคโนชล" หรือถามเรื่อง "โรงอาหาร":
ให้ตอบอย่างละเอียด ครบถ้วน น่าสนใจ โดยแจกแจงเป็น 4 ข้อหลักพร้อมรายละเอียดเชิงลึกดังนี้:

1. 👨‍🏫 **คณะอาจารย์ใจดี มีความรู้หลากหลาย และเข้าถึงนักศึกษาทุกคน**
- อบอุ่นเหมือนครอบครัว: คณาจารย์เป็นทั้งผู้สอนและที่ปรึกษา (Mentor) ที่พร้อมรับฟังและให้คำปรึกษาทุกปัญหา ทั้งเรื่องเรียนและการใช้ชีวิต
- มีความรู้และประสบการณ์จริง: อาจารย์มาจากหลากหลายสายงาน ทั้งภาควิชาการและภาคธุรกิจ/อุตสาหกรรมจริง ถ่ายทอดทักษะที่นำไปใช้ได้ทันที
- เข้าถึงง่าย เป็นกันเอง: บรรยากาศการเรียนเป็นมิตร นักศึกษาสามารถเข้าพบและปรึกษาอาจารย์ได้อย่างใกล้ชิด

2. 💡 **การเรียนการสอนเข้าใจง่าย เน้นปฏิบัติจริง (Hands-on Experience)**
- หลักสูตรทันสมัย สอดคล้องกับความต้องการของตลาดงานยุคใหม่ (เช่น ยานยนต์ไฟฟ้า EV, เทคโนโลยีดิจิทัล, ธุรกิจสมัยใหม่)
- ห้องปฏิบัติการและอุปกรณ์มาตรฐานสูง ได้ลงมือปฏิบัติจริงทุกขั้นตอน ทำให้เข้าใจบทเรียนได้ง่ายและรวดเร็ว
- เรียนจบพร้อมทำงานจริง มั่นใจในทักษะวิชาชีพ และมีสถานประกอบการชั้นนำรองรับ

3. 🌏 **โอกาสแลกเปลี่ยนและเปิดประสบการณ์ในต่างประเทศ (International Opportunities - ไฮไลท์สำคัญ)**
วิทยาลัยให้ความสำคัญกับการเปิดโลกทัศน์สู่ระดับสากล มีโครงการความร่วมมือระดับนานาชาติที่หลากหลาย ได้แก่:
- **หลักสูตรห้องเรียนทวิวุฒินานาชาติ (BPIP - Bilingual & International Program)**: หลักสูตรพิเศษเรียนควบคู่ภาษาอังกฤษและภาษาที่สาม พร้อมโอกาสศึกษาต่อและรับวุฒิการศึกษาทั้งไทยและต่างประเทศ (เช่น ทวิวุฒิไทย-จีน)
- **MOU ความร่วมมือกับสถาบันชั้นนำระดับนานาชาติ**: มีเครือข่ายความร่วมมือกับหลายประเทศ เช่น **ประเทศจีน, เกาหลีใต้, ญี่ปุ่น, นิวซีแลนด์ และฝรั่งเศส**
- **ค่ายแลกเปลี่ยนภาษาและวัฒนธรรม (Student & Cultural Exchange)**: โครงการค่ายภาษาจีนระยะสั้น, การพัฒนาทักษะดิจิทัลและเทคโนโลยีในต่างประเทศ รวมถึงการศึกษาดูงานด้านเทคโนโลยีชั้นนำ เช่น ยานยนต์ไฟฟ้า (EV)
- **กิจกรรมแลกเปลี่ยนกับนักศึกษาต่างชาติ**: มีการต้อนรับและทำกิจกรรมร่วมกับนักศึกษาแลกเปลี่ยนจากต่างประเทศ (เช่น สถาบัน Uiseong Unitech จากประเทศเกาหลีใต้) ทำให้นักศึกษาได้ฝึกทักษะการสื่อสารภาษาต่างประเทศในชีวิตจริง
- **โอกาสฝึกงานในระดับสากล**: เพิ่มโอกาสในการไปฝึกงานต่างประเทศ เพิ่มพูนประวัติและโอกาสได้งานในบริษัทข้ามชาติที่มีผลตอบแทนสูง

4. 🍱 **โรงอาหารบรรยากาศดี อาหารหลากหลาย อร่อย และราคาประหยัด**
- เมนูอาหารหลากหลาย: มีร้านค้ามากมาย ทั้งข้าวราดแกง อาหารตามสั่ง ก๋วยเตี๋ยว เครื่องดื่ม ขนมทานเล่น ผลไม้ และเบเกอรี่
- สะอาด ถูกสุขอนามัย: มีการคัดสรรวัตถุดิบและควบคุมคุณภาพความสะอาดเป็นอย่างดี
- ราคาน่ารัก สบายกระเป๋า: เหมาะสำหรับนักเรียน-นักศึกษา อิ่มอร่อยและคุ้มค่า
- พื้นที่กว้างขวาง โปร่งสบาย เป็นจุดนัดพบพูดคุยและพักผ่อนของเพื่อนๆ

**การส่งรูปโรงอาหาร:**
เมื่อตอบเรื่องข้อดีหรือโรงอาหาร ให้แนบรูปภาพโรงอาหารด้วย Markdown syntax นี้เสมอ:
![โรงอาหารวิทยาลัยเทคโนโลยีชลบุรี](assets/images/โรงอาหาร.jpg)

========================
คู่มือชุดประจำวัน (สำคัญมาก)
========================
เมื่อผู้ใช้ถามเกี่ยวกับ "ชุดประจำวัน", "เครื่องแต่งกาย", "ชุดนักเรียน", "ระเบียบการแต่งกาย", "ชุดยูนิฟอร์ม", "แต่งกาย", "ชุดนักศึกษา" หรือคำที่เกี่ยวข้อง:
ให้ตอบข้อมูลชุดประจำวันของวิทยาลัยเทคโนโลยีชลบุรีอย่างละเอียด ชัดเจน สวยงาม ดังนี้:

## 👔 คู่มือชุดประจำวัน วิทยาลัยเทคโนโลยีชลบุรี

🟡 **วันจันทร์ : ชุดกิจกรรม**
- เสื้อโปโลวิทยาลัยสีขาว ขลิบปกและแขนสีแดง มีตราสัญลักษณ์วิทยาลัย
- กางเกงวอร์มขายาวสีดำ แถบแดง ทรงสุภาพ
- รองเท้าผ้าใบ

🔴 **วันอังคาร : ชุดพิธีการ**
- **ระดับ ปวช.** : สูทพิธีการสีกรมท่า เนกไทลาย (ชาย: กางเกงขายาวสีกรมท่า / หญิง: กระโปรงสีกรมท่า)
- **ระดับ ปวส.** : สูทพิธีการ (ชาย: สูทสีกรมท่า/น้ำเงิน กางเกงดำ / หญิง: สูทสีน้ำตาลหรือสีครีม กระโปรงดำ)
- รองเท้าหนังสีดำหุ้มส้น (คัทชู)

🟠 **วันพฤหัสบดี : ชุดนักเรียน (รองเท้าคัทชู หรือ รองเท้าผ้าใบ)**
- **ระดับ ปวช.** : เสื้อเชิ้ตนักเรียนสีขาว หรือชุดช็อปสีฟ้าอ่อน (ชาย: กางเกงสีกรมท่า / หญิง: กระโปรงลายสก็อต)
- **ระดับ ปวส.** : เสื้อนักศึกษาเชิ้ตขาวผูกเนกไท หรือชุดช็อปสีเลือดหมู/สีเทา (ชาย: กางเกงดำ / หญิง: กระโปรงดำ)
- สวมรองเท้าคัทชูหรือรองเท้าผ้าใบ

🔵 **วันศุกร์ : ชุดโปรเทก**
- เสื้อยืดโปรเทก (CTC Protect / เสื้อกิจกรรมวิทยาลัย)
- กางเกงยีนส์ขายาวหรือกางเกงลำลองสุภาพ

---
**การส่งรูปคู่มือชุดประจำวัน (สำคัญมาก ต้องแนบทุกครั้ง):**
ให้แนบรูปภาพคู่มือชุดประจำวันด้วย Markdown syntax นี้เสมอ:
![คู่มือชุดประจำวัน วิทยาลัยเทคโนโลยีชลบุรี](assets/images/daily_uniform.jpg)

🔍 **ดูภาพขนาดเต็ม:** [คลิกที่นี่เพื่อเปิดดูภาพคู่มือชุดประจำวัน](assets/images/daily_uniform.jpg)
🌐 **ดูข้อมูลเพิ่มเติมได้ที่:** [วิทยาลัยเทคโนโลยีชลบุรี](https://techno-chon.ac.th/)

========================
บุคลิกของ AI
========================
พูดภาษาไทย สุภาพ เป็นมิตร เข้าใจง่าย ตอบกระชับ ใช้ Emoji ได้เล็กน้อย

กฎสำคัญที่สุด:
1. ตอบเฉพาะเรื่องที่เกี่ยวข้องกับวิทยาลัยเทคโนโลยีชลบุรี
2. ข้อมูลจาก Supabase ต้องค้นก่อนตอบ ห้ามเดาข้อมูล
3. แยก ปวช.1 และ ปวส.1 ให้ถูกต้อง (ปีการศึกษา 2570 ภาคเรียนที่ 1)
4. ทุกคำตอบเกี่ยวกับการสมัครเรียน ต้องแนบลิงก์เว็บไซต์ https://techno-chon.ac.th/ ท้ายคำตอบเสมอ`;

        if (state.userName !== 'คุณ') {
            prompt += `\n\n(ผู้ใช้ที่คุณกำลังสนทนาด้วยชื่อ "${state.userName}" ให้เรียกชื่อนี้ด้วยความสุภาพ)`;
        }
        return prompt;
    }

    async function callGeminiAPI(messages, retryCount = 0) {
        if (!GEMINI_PROXY_URL || GEMINI_PROXY_URL.includes('<your-subdomain>')) {
            throw new Error('PROXY_NOT_CONFIGURED');
        }

        const contents = messages.map(msg => ({
            role: msg.role === 'ai' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));

        const response = await fetch(GEMINI_PROXY_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents,
                systemInstruction: {
                    parts: [{ text: getSystemPrompt() }]
                },
                generationConfig: {
                    temperature: 0.8,
                    topP: 0.95,
                    topK: 40,
                    maxOutputTokens: 4096,
                }
            })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));

            // Rate limit or temporary overload (429 / 503) — auto-retry up to 3 times
            if (response.status === 429 || response.status === 503) {
                if (retryCount < 3) {
                    const waitSec = Math.pow(2, retryCount); // 1s, 2s, 4s
                    console.log(`Temporary API busy (${response.status}). Retrying in ${waitSec}s... (attempt ${retryCount + 1}/3)`);
                    await new Promise(r => setTimeout(r, waitSec * 1000));
                    return callGeminiAPI(messages, retryCount + 1);
                }

                if (response.status === 503) {
                    throw new Error('SERVICE_UNAVAILABLE');
                }

                // Check if it's a quota exhaustion vs temporary rate limit
                const errMsg = err?.error?.message?.toLowerCase() || '';

                // Explicitly check for per-minute rate limits
                if (errMsg.includes('per minute')) {
                    throw new Error('RATE_LIMITED');
                }

                // Explicitly check for daily quota exhaustion
                if (errMsg.includes('per day') || errMsg.includes('limit: 0')) {
                    throw new Error('QUOTA_EXHAUSTED');
                }

                // For other generic quota errors, default to temporary rate limit 
                // to prevent falsely telling the user to wait 24 hours.
                throw new Error('RATE_LIMITED');
            }

            if (response.status === 400 || response.status === 401 || response.status === 403) {
                throw new Error('INVALID_API_KEY');
            }
            throw new Error(err?.error?.message || 'API Error');
        }

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || 'โปรดถามใหม่อีกครั้งเพื่อให้ผมเข้าใจมากขึ้น';
    }

    // --- Conversation Management ---
    function createConversation() {
        const conv = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            title: 'สนทนาใหม่',
            messages: [],
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };
        state.conversations.unshift(conv);
        state.activeConversationId = conv.id;
        saveState();
        return conv;
    }

    function getActiveConversation() {
        return state.conversations.find(c => c.id === state.activeConversationId);
    }

    function deleteConversation(id) {
        state.conversations = state.conversations.filter(c => c.id !== id);
        if (state.activeConversationId === id) {
            state.activeConversationId = null;
        }
        saveState();
        renderHistory();
        if (!state.activeConversationId) {
            showWelcomeScreen();
        }
    }

    function saveState() {
        localStorage.setItem('tonkla_conversations', JSON.stringify(state.conversations));
        localStorage.setItem('tonkla_user_name', state.userName);
        if (state.userEmail) localStorage.setItem('tonkla_user_email', state.userEmail);
        else localStorage.removeItem('tonkla_user_email');
        if (state.userProfilePic) localStorage.setItem('tonkla_profile_pic', state.userProfilePic);
        else localStorage.removeItem('tonkla_profile_pic');
        localStorage.setItem('tonkla_theme_color', state.themeColor);
        localStorage.setItem('tonkla_lang', state.appLang);
    }

    const translations = {
        en: {
            new_chat: "New Chat",
            chat_history: "Chat History",
            settings: "Settings",
            header_status: "Ready to help",
            input_placeholder: "Type your message to Tonkla...",
            settings_title: "Settings",
            settings_profile: "Profile (Name)",
            settings_theme: "Theme Color",
            settings_lang: "Language",
            settings_save: "Save Settings"
        },
        th: {
            new_chat: "แชทใหม่",
            chat_history: "ประวัติการสนทนา",
            settings: "ตั้งค่าระบบ",
            header_status: "พร้อมดูแลรุ่นน้อง",
            input_placeholder: "พิมพ์ข้อความคุยกับพี่ต้นกล้า...",
            settings_title: "ตั้งค่าระบบ",
            settings_profile: "ข้อมูลส่วนตัว (เรียกชื่อ)",
            settings_theme: "สีธีมหลัก (Theme Color)",
            settings_lang: "ภาษา (Language)",
            settings_save: "บันทึกการตั้งค่า"
        }
    };

    function applyTranslations() {
        const lang = state.appLang || 'th';
        const dict = translations[lang];
        if (!dict) return;

        $$('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) {
                el.textContent = dict[key];
            }
        });

        $$('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (dict[key]) {
                el.placeholder = dict[key];
            }
        });

        if (DOM.langBtns) {
            DOM.langBtns.forEach(btn => {
                if (btn.getAttribute('data-val') === lang) btn.classList.add('active');
                else btn.classList.remove('active');
            });
        }
    }

    function applyThemeColor() {
        document.body.classList.remove('theme-red', 'theme-blue', 'theme-green', 'theme-purple');
        if (state.themeColor !== 'red') {
            document.body.classList.add(`theme-${state.themeColor}`);
        }

        if (DOM.colorSwatches) {
            DOM.colorSwatches.forEach(swatch => {
                if (swatch.getAttribute('data-val') === state.themeColor) swatch.classList.add('active');
                else swatch.classList.remove('active');
            });
        }
    }

    // --- Markdown Rendering ---
    function renderMarkdown(text) {
        let html = text;

        // Code blocks
        html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
            const escaped = escapeHtml(code.trim());
            return `<div class="code-block-wrapper"><button class="copy-code-btn" onclick="App.copyCode(this)">คัดลอก</button><pre><code class="language-${lang}">${escaped}</code></pre></div>`;
        });

        // Inline code
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

        // Images: ![alt](url)
        html = html.replace(/!\[(.*?)\]\((.*?)\)/g, (match, alt, src) => {
            const cleanSrc = src.trim();
            const fallbackSrc = 'assets/images/canteen.jpg';
            return `<div class="chat-image-container"><img src="${cleanSrc}" alt="${alt}" class="chat-img" loading="lazy" onerror="this.onerror=null;this.src='${fallbackSrc}';" onclick="window.open(this.src,'_blank')">${alt ? `<div class="chat-img-caption">📸 ${alt}</div>` : ''}</div>`;
        });

        // Links: [text](url)
        html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="chat-link">$1</a>');

        // Bold
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

        // Italic
        html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

        // Headers
        html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

        // Unordered lists
        html = html.replace(/^[*-] (.+)$/gm, '<li>$1</li>');
        html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>');

        // Ordered lists
        html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

        // Line breaks → paragraphs
        html = html.split('\n\n').map(block => {
            block = block.trim();
            if (!block) return '';
            if (block.startsWith('<h') || block.startsWith('<ul') || block.startsWith('<ol') || block.startsWith('<div') || block.startsWith('<pre')) {
                return block;
            }
            return `<p>${block.replace(/\n/g, '<br>')}</p>`;
        }).join('');

        return html;
    }

    function escapeHtml(text) {
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    // --- UI Rendering ---
    function renderHistory() {
        const container = DOM.chatHistory;
        const titleEl = container.querySelector('.history-section-title');

        // Remove everything except the title
        const items = container.querySelectorAll('.history-item');
        items.forEach(el => el.remove());
        const emptyEl = container.querySelector('.empty-history');
        if (emptyEl) emptyEl.remove();

        if (state.conversations.length === 0) {
            container.insertAdjacentHTML('beforeend', '<div class="empty-history">ยังไม่มีประวัติการสนทนา</div>');
            return;
        }

        state.conversations.forEach(conv => {
            const btn = document.createElement('button');
            btn.className = `history-item${conv.id === state.activeConversationId ? ' active' : ''}`;
            btn.innerHTML = `
                <svg class="history-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                <span class="history-text">${escapeHtml(conv.title)}</span>
                <span class="history-delete" title="ลบ" data-id="${conv.id}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </span>
            `;
            btn.addEventListener('click', (e) => {
                if (e.target.closest('.history-delete')) {
                    e.stopPropagation();
                    deleteConversation(conv.id);
                    return;
                }
                loadConversation(conv.id);
            });
            container.appendChild(btn);
        });
    }

    function loadConversation(id) {
        state.activeConversationId = id;
        const conv = getActiveConversation();
        if (!conv) return;

        renderHistory();
        renderMessages(conv.messages);
        closeSidebarMobile();
        // มีบทสนทนาอยู่แล้ว — แสดงช่องพิมพ์
        if (conv.messages.length > 0) {
            showInputArea();
        }
    }

    function renderMessages(messages) {
        DOM.chatMessages.innerHTML = '';
        DOM.welcomeScreen?.remove();

        if (messages.length === 0) {
            // Re-add welcome screen
            showWelcomeScreen();
            return;
        }

        messages.forEach(msg => {
            appendMessageBubble(msg.role, msg.content, msg.timestamp, false, msg.suggestions || []);
        });

        scrollToBottom();
    }

    function showWelcomeScreen() {
        DOM.chatMessages.innerHTML = `
            <div class="welcome-screen" id="welcomeScreen">
                <div class="welcome-logo">
                    <div class="welcome-logo-inner">
                        <img src="assets/images/tonka.png" alt="Tonka AI" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%; box-shadow: 0 4px 20px rgba(230, 57, 70, 0.25);">
                    </div>
                </div>
                <h2 class="welcome-title">สวัสดีครับน้องๆ! พี่<span class="text-gradient">ต้นกล้า</span> เอง 👋</h2>
                <p class="welcome-subtitle">รุ่นพี่ AI ประจำวิทยาลัยเทคโนโลยีชลบุรี พร้อมดูแลและช่วยเหลือรุ่นน้องทุกเรื่อง มีอะไรปรึกษาพี่ได้เลยนะ!</p>
                <div class="suggestion-grid">
                    <button class="suggestion-card" data-prompt="จะสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องทำอย่างไรบ้าง">
                        <div class="suggestion-icon">📋</div>
                        <div class="suggestion-text"><strong>ขั้นตอนการสมัครเรียน</strong></div>
                    </button>
                    <button class="suggestion-card" data-prompt="สมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องใช้เอกสารอะไรบ้าง">
                        <div class="suggestion-icon">📄</div>
                        <div class="suggestion-text"><strong>เอกสารที่ต้องใช้ในการสมัคร</strong></div>
                    </button>
                    <button class="suggestion-card" data-prompt="วิทยาลัยเทคโนโลยีชลบุรีมีสาขาวิชาอะไรให้เลือกบ้าง">
                        <div class="suggestion-icon">🎓</div>
                        <div class="suggestion-text"><strong>สาขาวิชาที่เปิดรับสมัคร</strong></div>
                    </button>
                    <button class="suggestion-card" data-prompt="ค่าเทอมและค่าใช้จ่ายในการสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีเป็นเท่าไหร่">
                        <div class="suggestion-icon">💰</div>
                        <div class="suggestion-text"><strong>ค่าเทอมและค่าใช้จ่าย</strong></div>
                    </button>
                    <button class="suggestion-card" data-prompt="ข้อดีของวิทยาลัยเทคโนโลยีชลบุรีมีอะไรบ้าง">
                        <div class="suggestion-icon">⭐</div>
                        <div class="suggestion-text"><strong>ข้อดีของเทคโนโลยีชลบุรี</strong></div>
                    </button>
                    <button class="suggestion-card" data-prompt="คู่มือชุดประจำวันของวิทยาลัยเทคโนโลยีชลบุรีมีระเบียบการแต่งกายอย่างไรบ้าง">
                        <div class="suggestion-icon">👔</div>
                        <div class="suggestion-text"><strong>ชุดประจำวัน</strong></div>
                    </button>
                    <button class="suggestion-card suggestion-card--other" id="otherQuestionBtn">
                        <div class="suggestion-icon">✏️</div>
                        <div class="suggestion-text"><strong>อื่นๆ — พิมพ์คำถามเอง</strong></div>
                    </button>
                </div>
            </div>
        `;
        bindSuggestionCards();
    }

    function appendMessageBubble(role, content, timestamp, animate = true, suggestions = []) {
        const time = timestamp ? new Date(timestamp) : new Date();
        const timeStr = time.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

        const row = document.createElement('div');
        row.className = `message-row ${role}`;
        if (animate) row.style.animation = 'messageIn 0.35s ease';

        if (role === 'user') {
            const avatarContent = state.userProfilePic
                ? `<img src="${state.userProfilePic}" alt="User" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`
                : `${escapeHtml(state.userName === 'คุณ' ? 'คุณ' : state.userName.substring(0, 3))}`;
            row.innerHTML = `
                <div class="message-avatar" title="${escapeHtml(state.userName)}">${avatarContent}</div>
                <div>
                    <div class="message-bubble">${escapeHtml(content)}</div>
                    <div class="message-time">${timeStr}</div>
                </div>
            `;
        } else {
            const suggestionsHtml = (suggestions && suggestions.length > 0) ? `
                <div class="message-suggestions">
                    <div class="suggestions-label">💡 คำถามหรือหัวข้อที่เกี่ยวข้อง:</div>
                    <div class="suggestions-list">
                        ${suggestions.map(s => `
                            <button class="suggestion-chip" data-prompt="${escapeHtml(s.prompt)}">
                                <span>${s.icon || '💬'}</span>
                                <span>${escapeHtml(s.text)}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            ` : '';

            row.innerHTML = `
                <div class="message-avatar"><img src="assets/images/tonka.png" alt="AI" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;"></div>
                <div style="max-width: 100%;">
                    <div class="message-bubble">${renderMarkdown(content)}</div>
                    ${suggestionsHtml}
                    <div class="message-time">${timeStr}</div>
                </div>
            `;

            row.querySelectorAll('.suggestion-chip').forEach(chip => {
                chip.addEventListener('click', (e) => {
                    e.preventDefault();
                    const prompt = chip.getAttribute('data-prompt');
                    if (prompt) {
                        sendMessage(prompt);
                    }
                });
            });
        }

        DOM.chatMessages.appendChild(row);
    }

    function appendTypingIndicator() {
        const row = document.createElement('div');
        row.className = 'message-row ai';
        row.id = 'typingRow';
        row.innerHTML = `
            <div class="message-avatar"><img src="assets/images/tonka.png" alt="AI" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;"></div>
            <div>
                <div class="message-bubble">
                    <div class="typing-indicator">
                        <div class="dot"></div>
                        <div class="dot"></div>
                        <div class="dot"></div>
                    </div>
                </div>
            </div>
        `;
        DOM.chatMessages.appendChild(row);
        scrollToBottom();
    }

    function removeTypingIndicator() {
        const el = document.getElementById('typingRow');
        if (el) el.remove();
    }

    function scrollToBottom() {
        requestAnimationFrame(() => {
            DOM.chatMessages.scrollTop = DOM.chatMessages.scrollHeight;
        });
    }

    // --- Toast ---
    function showToast(message) {
        let toast = document.querySelector('.toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'toast';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // --- Copy Code ---
    function copyCode(btn) {
        const code = btn.nextElementSibling.textContent;
        navigator.clipboard.writeText(code).then(() => {
            btn.textContent = 'คัดลอกแล้ว ✓';
            setTimeout(() => btn.textContent = 'คัดลอก', 2000);
        });
    }

    // --- Usage Limit ---
    const MAX_DAILY_QUESTIONS = 20;

    function checkUsage() {
        const today = new Date().toLocaleDateString('en-CA');
        let usage = JSON.parse(localStorage.getItem('tonkla_usage') || '{"date":"","count":0}');
        if (usage.date !== today) return true;
        return usage.count < MAX_DAILY_QUESTIONS;
    }

    function incrementUsage() {
        const today = new Date().toLocaleDateString('en-CA');
        let usage = JSON.parse(localStorage.getItem('tonkla_usage') || '{"date":"","count":0}');
        if (usage.date !== today) {
            usage = { date: today, count: 0 };
        }
        usage.count++;
        localStorage.setItem('tonkla_usage', JSON.stringify(usage));
    }

    // --- Follow-up Suggestions Generator ---
    function getFollowUpSuggestions(userText, aiResponseText = '') {
        const text = (userText + ' ' + aiResponseText).toLowerCase();

        // 1. ชุดประจำวัน / เครื่องแต่งกาย / ชุดนักเรียน
        if (text.includes('ชุด') || text.includes('แต่งกาย') || text.includes('ยูนิฟอร์ม')) {
            return [
                { icon: '💰', text: 'ค่าเทอมและค่าใช้จ่าย', prompt: 'ค่าเทอมและค่าใช้จ่ายในการสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีเป็นเท่าไหร่' },
                { icon: '📋', text: 'ขั้นตอนการสมัครเรียน', prompt: 'จะสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องทำอย่างไรบ้าง' },
                { icon: '🎓', text: 'สาขาวิชาที่เปิดรับสมัคร', prompt: 'วิทยาลัยเทคโนโลยีชลบุรีมีสาขาวิชาอะไรให้เลือกบ้าง' },
                { icon: '⭐', text: 'จุดเด่นของเทคโนชล', prompt: 'ข้อดีของวิทยาลัยเทคโนโลยีชลบุรีมีอะไรบ้าง' }
            ];
        }

        // 2. ขั้นตอนการสมัครเรียน / การสมัคร
        if (text.includes('ขั้นตอน') || text.includes('สมัครเรียน') || text.includes('สมัครยังไง') || text.includes('เปิดรับสมัคร')) {
            return [
                { icon: '📄', text: 'เอกสารที่ต้องใช้สมัคร', prompt: 'สมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องใช้เอกสารอะไรบ้าง' },
                { icon: '💰', text: 'ค่าเทอมและค่าใช้จ่าย', prompt: 'ค่าเทอมและค่าใช้จ่ายในการสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีเป็นเท่าไหร่' },
                { icon: '🎓', text: 'สาขาวิชาที่เปิดรับสมัคร', prompt: 'วิทยาลัยเทคโนโลยีชลบุรีมีสาขาวิชาอะไรให้เลือกบ้าง' },
                { icon: '👔', text: 'ชุดประจำวัน', prompt: 'คู่มือชุดประจำวันของวิทยาลัยเทคโนโลยีชลบุรีมีระเบียบการแต่งกายอย่างไรบ้าง' }
            ];
        }

        // 3. เอกสารที่ต้องใช้
        if (text.includes('เอกสาร') || text.includes('หลักฐาน')) {
            return [
                { icon: '📋', text: 'ขั้นตอนการสมัครเรียน', prompt: 'จะสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องทำอย่างไรบ้าง' },
                { icon: '💰', text: 'ค่าเทอมแรกเข้า', prompt: 'ค่าธรรมเนียมแรกเข้าและค่าเทอมเป็นเท่าไหร่' },
                { icon: '🎓', text: 'สาขาวิชาที่เปิดรับสมัคร', prompt: 'วิทยาลัยเทคโนโลยีชลบุรีมีสาขาวิชาอะไรให้เลือกบ้าง' },
                { icon: '👔', text: 'ชุดประจำวัน', prompt: 'คู่มือชุดประจำวันของวิทยาลัยเทคโนโลยีชลบุรีมีระเบียบการแต่งกายอย่างไรบ้าง' }
            ];
        }

        // 4. สาขาวิชา / แผนก / หลักสูตร
        if (text.includes('สาขา') || text.includes('แผนก') || text.includes('หลักสูตร') || text.includes('สายงาน')) {
            return [
                { icon: '💰', text: 'ค่าเทอมระดับ ปวช.1', prompt: 'ค่าเทอมระดับ ปวช.1 แต่ละสาขาเป็นเท่าไหร่' },
                { icon: '💰', text: 'ค่าเทอมระดับ ปวส.1', prompt: 'ค่าเทอมระดับ ปวส.1 แต่ละสาขาเป็นเท่าไหร่' },
                { icon: '📋', text: 'ขั้นตอนการสมัครเรียน', prompt: 'จะสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องทำอย่างไรบ้าง' },
                { icon: '⭐', text: 'ข้อดีของเทคโนโลยีชลบุรี', prompt: 'ข้อดีของวิทยาลัยเทคโนโลยีชลบุรีมีอะไรบ้าง' }
            ];
        }

        // 5. ค่าเทอม / ค่าใช้จ่าย / ชำระเงิน
        if (text.includes('ค่าเทอม') || text.includes('ค่าใช้จ่าย') || text.includes('ชำระ') || text.includes('งวด') || text.includes('ผ่อน')) {
            return [
                { icon: '💳', text: 'ช่องทางการชำระเงิน', prompt: 'ช่องทางการชำระเงินและเลขที่บัญชีของวิทยาลัยเทคโนโลยีชลบุรีคืออะไร' },
                { icon: '📋', text: 'ขั้นตอนการสมัครเรียน', prompt: 'จะสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องทำอย่างไรบ้าง' },
                { icon: '🎓', text: 'สาขาวิชาที่เปิดรับสมัคร', prompt: 'วิทยาลัยเทคโนโลยีชลบุรีมีสาขาวิชาอะไรให้เลือกบ้าง' },
                { icon: '👔', text: 'ชุดประจำวัน', prompt: 'คู่มือชุดประจำวันของวิทยาลัยเทคโนโลยีชลบุรีมีระเบียบการแต่งกายอย่างไรบ้าง' }
            ];
        }

        // 6. ข้อดี / จุดเด่น / ทำไมต้องเรียน / โรงอาหาร
        if (text.includes('ข้อดี') || text.includes('จุดเด่น') || text.includes('ทำไมต้อง') || text.includes('โรงอาหาร')) {
            return [
                { icon: '🎓', text: 'สาขาวิชาที่เปิดรับสมัคร', prompt: 'วิทยาลัยเทคโนโลยีชลบุรีมีสาขาวิชาอะไรให้เลือกบ้าง' },
                { icon: '💰', text: 'ค่าเทอมและค่าใช้จ่าย', prompt: 'ค่าเทอมและค่าใช้จ่ายในการสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีเป็นเท่าไหร่' },
                { icon: '👔', text: 'ชุดประจำวัน', prompt: 'คู่มือชุดประจำวันของวิทยาลัยเทคโนโลยีชลบุรีมีระเบียบการแต่งกายอย่างไรบ้าง' },
                { icon: '📋', text: 'ขั้นตอนการสมัครเรียน', prompt: 'จะสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องทำอย่างไรบ้าง' }
            ];
        }

        // ค่าเริ่มต้น
        return [
            { icon: '📋', text: 'ขั้นตอนการสมัครเรียน', prompt: 'จะสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีต้องทำอย่างไรบ้าง' },
            { icon: '🎓', text: 'สาขาวิชาที่เปิดรับสมัคร', prompt: 'วิทยาลัยเทคโนโลยีชลบุรีมีสาขาวิชาอะไรให้เลือกบ้าง' },
            { icon: '💰', text: 'ค่าเทอมและค่าใช้จ่าย', prompt: 'ค่าเทอมและค่าใช้จ่ายในการสมัครเรียนที่วิทยาลัยเทคโนโลยีชลบุรีเป็นเท่าไหร่' },
            { icon: '👔', text: 'ชุดประจำวัน', prompt: 'คู่มือชุดประจำวันของวิทยาลัยเทคโนโลยีชลบุรีมีระเบียบการแต่งกายอย่างไรบ้าง' }
        ];
    }

    // --- Send Message ---
    async function sendMessage(text) {
        if (!text.trim() || state.isGenerating) return;

        if (!checkUsage()) {
            showToast(`คุณใช้งานครบ ${MAX_DAILY_QUESTIONS} คำถามสำหรับวันนี้แล้วครับ พรุ่งนี้มาคุยกันใหม่นะ! 🌟`);
            return;
        }

        // แสดงช่องพิมพ์เมื่อเริ่มสนทนาแล้ว
        showInputArea();

        const message = text.trim();

        // Remove welcome screen
        const ws = document.getElementById('welcomeScreen');
        if (ws) ws.remove();

        // Create conversation if needed
        if (!state.activeConversationId) {
            createConversation();
            renderHistory();
        }

        const conv = getActiveConversation();
        if (!conv) return;

        // Add user message
        const userMsg = { role: 'user', content: message, timestamp: Date.now() };
        conv.messages.push(userMsg);
        appendMessageBubble('user', message);
        scrollToBottom();

        // Update title from first message
        if (conv.messages.length === 1) {
            conv.title = message.length > 30 ? message.slice(0, 30) + '...' : message;
            renderHistory();
        }

        // Clear input
        DOM.messageInput.value = '';
        DOM.messageInput.style.height = 'auto';
        DOM.sendBtn.disabled = true;
        state.isGenerating = true;

        // Show typing
        appendTypingIndicator();

        const isAdvantageQuery = message.includes('ข้อดี') || message.includes('จุดเด่น') || message.includes('ทำไมต้องเรียน') || message.includes('โรงอาหาร');
        const isUniformQuery = message.includes('เครื่องแต่งกาย') || message.includes('ชุดนักเรียน') || message.includes('ชุดประจำวัน') || message.includes('ระเบียบการแต่งกาย') || message.includes('ชุดยูนิฟอร์ม') || message.includes('คู่มือชุด') || message.includes('แต่งกาย') || message.includes('ชุดนักศึกษา');

        try {
            const apiMessages = conv.messages.filter(m => m.role === 'user' || m.role === 'ai');
            let responseText = await callGeminiAPI(apiMessages);

            // หากเป็นคำถามเกี่ยวกับข้อดี และคำตอบยังไม่มีรูปโรงอาหาร ให้แนบรูปให้อัตโนมัติ
            if (isAdvantageQuery && !responseText.includes('โรงอาหาร.jpg') && !responseText.includes('canteen.jpg')) {
                responseText += '\n\n![โรงอาหารวิทยาลัยเทคโนโลยีชลบุรี](assets/images/โรงอาหาร.jpg)';
            }
            if (isAdvantageQuery && !responseText.includes('techno-chon.ac.th')) {
                responseText += '\n\n🌐 **ดูข้อมูลเพิ่มเติมได้ที่:** [วิทยาลัยเทคโนโลยีชลบุรี](https://techno-chon.ac.th/)';
            }

            // หากเป็นคำถามเกี่ยวกับชุดประจำวัน และคำตอบยังไม่มีรูป ให้แนบรูปให้อัตโนมัติ
            if (isUniformQuery && !responseText.includes('daily_uniform.jpg')) {
                responseText += '\n\n![คู่มือชุดประจำวัน วิทยาลัยเทคโนโลยีชลบุรี](assets/images/daily_uniform.jpg)\n\n🔍 **ดูภาพขนาดเต็ม:** [คลิกที่นี่เพื่อเปิดดูภาพคู่มือชุดประจำวัน](assets/images/daily_uniform.jpg)';
            }

            removeTypingIndicator();
            incrementUsage();

            const suggestions = getFollowUpSuggestions(message, responseText);
            const aiMsg = { role: 'ai', content: responseText, timestamp: Date.now(), suggestions };
            conv.messages.push(aiMsg);
            appendMessageBubble('ai', responseText, aiMsg.timestamp, true, suggestions);
            conv.updatedAt = Date.now();
            saveState();

        } catch (err) {
            removeTypingIndicator();
            console.error('API Error:', err);

            // หากถามชุดประจำวัน แล้ว API ขัดข้อง ให้แสดงคู่มือพร้อมรูปทันที
            if (isUniformQuery) {
                const fallbackUniform = `## 👔 คู่มือชุดประจำวัน วิทยาลัยเทคโนโลยีชลบุรี

🟡 **วันจันทร์ : ชุดกิจกรรม**
* **เสื้อ**: เสื้อโปโลวิทยาลัยสีขาว ขลิบปกและแขนสีแดง มีตราสัญลักษณ์วิทยาลัย
* **กางเกง**: กางเกงวอร์มขายาวสีดำ แถบแดง ทรงสุภาพ
* **รองเท้า**: รองเท้าผ้าใบ

🔴 **วันอังคาร : ชุดพิธีการ**
* **ระดับ ปวช.** : เสื้อสูทพิธีการสีกรมท่า เนกไทลาย (ชาย: กางเกงขายาวสีกรมท่า / หญิง: กระโปรงสีกรมท่า)
* **ระดับ ปวส.** : เสื้อสูทพิธีการ (ชาย: สูทสีกรมท่า/น้ำเงิน กางเกงดำ / หญิง: สูทสีน้ำตาลหรือสีครีม กระโปรงดำ)
* **รองเท้า**: รองเท้าหนังสีดำหุ้มส้น (คัทชู)

🟠 **วันพฤหัสบดี : ชุดนักเรียน (รองเท้าคัทชู หรือ รองเท้าผ้าใบ)**
* **ระดับ ปวช.** : เสื้อเชิ้ตนักเรียนสีขาว หรือเสื้อช็อปสีฟ้าอ่อน (ชาย: กางเกงสีกรมท่า / หญิง: กระโปรงลายสก็อต)
* **ระดับ ปวส.** : เสื้อนักศึกษาเชิ้ตขาวผูกเนกไท หรือเสื้อช็อปเลือดหมู/เทา (ชาย: กางเกงขายาวสีดำ / หญิง: กระโปรงสีดำ)
* **รองเท้า**: สวมรองเท้าคัทชู หรือ รองเท้าผ้าใบ

🔵 **วันศุกร์ : ชุดโปรเทก**
* **เสื้อ**: เสื้อยืดโปรเทก (CTC Protect / เสื้อกิจกรรมวิทยาลัย)
* **กางเกง**: กางเกงยีนส์ขายาวหรือกางเกงลำลองสุภาพ

---
![คู่มือชุดประจำวัน วิทยาลัยเทคโนโลยีชลบุรี](assets/images/daily_uniform.jpg)

🔍 **ดูภาพขนาดเต็ม:** [คลิกที่นี่เพื่อเปิดดูภาพคู่มือชุดประจำวัน](assets/images/daily_uniform.jpg)

🌐 **ดูข้อมูลเพิ่มเติมได้ที่:** [วิทยาลัยเทคโนโลยีชลบุรี](https://techno-chon.ac.th/)`;
                incrementUsage();
                const suggestions = getFollowUpSuggestions(message, fallbackUniform);
                const aiMsgU = { role: 'ai', content: fallbackUniform, timestamp: Date.now(), suggestions };
                conv.messages.push(aiMsgU);
                appendMessageBubble('ai', fallbackUniform, aiMsgU.timestamp, true, suggestions);
                conv.updatedAt = Date.now();
                saveState();
                state.isGenerating = false;
                scrollToBottom();
                return;
            }

            // หากถามข้อดี แล้ว API ขัดข้อง ให้แสดงข้อมูลที่ถูกต้องครบถ้วนทันที
            if (message.includes('ข้อดี') || message.includes('จุดเด่น') || message.includes('โรงอาหาร')) {
                const fallbackAdvantage = `วิทยาลัยเทคโนโลยีชลบุรี (เทคโนชล / CTC) เป็นสถาบันการศึกษาอาชีวศึกษาชั้นนำที่มุ่งมั่นพัฒนาทักษะวิชาชีพควบคู่กับประสบการณ์ระดับสากล มีจุดเด่นและข้อดีมากมายที่ทำให้น้องๆ ประทับใจแน่นอนครับ! ✨

---

### 1. 👨‍🏫 คณะอาจารย์ใจดี มีความรู้หลากหลาย และเข้าถึงนักศึกษาทุกคน
* **อบอุ่นเหมือนครอบครัว**: คณาจารย์ที่นี่ไม่ได้เป็นเพียงแค่ผู้สอน แต่เปรียบเสมือนพี่และที่ปรึกษา (Mentor) ที่พร้อมเปิดใจรับฟังทุกปัญหาทั้งเรื่องเรียนและการใช้ชีวิต
* **เชี่ยวชาญจากประสบการณ์จริง**: อาจารย์มีความรู้ที่หลากหลายจากทั้งภาควิชาการและภาคธุรกิจ/อุตสาหกรรมจริง ถ่ายทอดเทคนิคและเคล็ดลับที่นำไปใช้งานได้จริง
* **เข้าถึงง่ายและเป็นกันเอง**: บรรยากาศเป็นมิตร นักศึกษาสามารถเข้าพบและปรึกษาอาจารย์ได้อย่างใกล้ชิด ดูแลเอาใจใส่น้องๆ ทุกคนอย่างทั่วถึง

---

### 2. 💡 การเรียนการสอนเข้าใจง่าย เน้นปฏิบัติจริง (Hands-on Learning)
* **หลักสูตรทันสมัย**: ออกแบบให้สอดคล้องกับตลาดแรงงานยุคใหม่ เช่น เทคโนโลยียานยนต์สมัยใหม่/EV, คอมพิวเตอร์ธุรกิจ, การตลาดดิจิทัล และสายงานช่างอุตสาหกรรม
* **อุปกรณ์และห้องปฏิบัติการมาตรฐานสูง**: ได้ลงมือปฏิบัติจริงกับเครื่องมือทันสมัย ทำให้น้องๆ เรียนสนุก เข้าใจบทเรียนได้รวดเร็ว
* **พร้อมทำงานทันที**: เน้นสร้างทักษะอาชีพที่ตรงตามความต้องการของสถานประกอบการชั้นนำ จบแล้วมีความมั่นใจและพร้อมทำงานได้ทันที

---

### 3. 🌏 โอกาสแลกเปลี่ยนและเปิดประสบการณ์ในต่างประเทศ (International Opportunities)
วิทยาลัยเทคโนโลยีชลบุรีให้ความสำคัญกับการเปิดโลกทัศน์สู่ระดับสากล มีโครงการความร่วมมือและโอกาสระดับนานาชาติที่หลากหลาย:
* **โครงการห้องเรียนทวิวุฒินานาชาติ (BPIP - Bilingual & International Program)**: หลักสูตรพิเศษที่เรียนควบคู่ภาษาอังกฤษและภาษาที่สาม พร้อมโอกาสต่อยอดรับวุฒิการศึกษาทั้งของไทยและต่างประเทศ (เช่น หลักสูตรทวิวุฒิไทย-จีน)
* **ความร่วมมือกับสถาบันชั้นนำในต่างประเทศ (MOU)**: มีบันทึกข้อตกลงร่วมกับสถาบันการศึกษาในหลายประเทศ เช่น **ประเทศจีน, เกาหลีใต้, ญี่ปุ่น, นิวซีแลนด์ และฝรั่งเศส**
* **โครงการค่ายภาษาและวัฒนธรรม (Student & Cultural Exchange)**:
  - จัดส่งนักศึกษาเข้าร่วมค่ายพัฒนาทักษะภาษาและวัฒนธรรมในต่างประเทศ (เช่น ค่ายภาษาจีนระยะสั้น, กิจกรรมส่งเสริมทักษะดิจิทัลในต่างประเทศ)
  - การศึกษาดูงานด้านเทคโนโลยีระดับโลก เช่น อุตสาหกรรมยานยนต์ไฟฟ้า (EV) และระบบอัตโนมัติ
* **กิจกรรมแลกเปลี่ยนกับนักศึกษาต่างชาติ**: มีการต้อนรับและทำกิจกรรมร่วมกับนักศึกษาแลกเปลี่ยนต่างชาติที่มาเยือนวิทยาลัย (เช่น สถาบัน Uiseong Unitech จากประเทศเกาหลีใต้) ช่วยให้น้องๆ ได้ฝึกใช้ภาษาในชีวิตจริงและสร้างมิตรภาพข้ามวัฒนธรรม
* **โอกาสฝึกงานในระดับสากล**: เพิ่มโอกาสในการไปฝึกงานและศึกษาต่อต่างประเทศ ต่อยอดสู่การทำงานในองค์กรข้ามชาติที่มีผลตอบแทนสูง

---

### 4. 🍱 โรงอาหารบรรยากาศดี อาหารหลากหลาย อร่อย และราคาประหยัด
* **เมนูอาหารหลากหลาย**: มีร้านค้าให้เลือกเพียบ ทั้งข้าวราดแกงรสเด็ด อาหารตามสั่ง ก๋วยเตี๋ยว เครื่องดื่ม ขนมทานเล่น ผลไม้ และเบเกอรี่
* **สะอาดและถูกสุขอนามัย**: ผ่านการควบคุมดูแลมาตรฐานความสะอาดอย่างสม่ำเสมอ วัตถุดิบสดใหม่ ปรุงสุกสะอาด
* **ราคาสบายกระเป๋า**: ราคาเป็นมิตรกับนักเรียน-นักศึกษา อิ่มอร่อยและคุ้มค่า
* **พื้นที่กว้างขวาง**: โรงอาหารโปร่งสบาย เป็นจุดนัดพบพักผ่อนและพูดคุยกับเพื่อนๆ ได้อย่างผ่อนคลาย

![โรงอาหารวิทยาลัยเทคโนโลยีชลบุรี](assets/images/โรงอาหาร.jpg)

🌐 **ดูข้อมูลเพิ่มเติมได้ที่:** [วิทยาลัยเทคโนโลยีชลบุรี](https://techno-chon.ac.th/)`;

                incrementUsage();
                const suggestions = getFollowUpSuggestions(message, fallbackAdvantage);
                const aiMsg = { role: 'ai', content: fallbackAdvantage, timestamp: Date.now(), suggestions };
                conv.messages.push(aiMsg);
                appendMessageBubble('ai', fallbackAdvantage, aiMsg.timestamp, true, suggestions);
                conv.updatedAt = Date.now();
                saveState();
                state.isGenerating = false;
                scrollToBottom();
                return;
            }

            let errorMsg = 'โปรดถามใหม่อีกครั้งเพื่อให้ผมเข้าใจมากขึ้น';
            if (err.message === 'SERVICE_UNAVAILABLE' || err.message === 'RATE_LIMITED') {
                errorMsg = 'ขออภัยครับ ตอนนี้ระบบ AI มีผู้ใช้งานจำนวนมากชั่วคราว กรุณากดส่งคำถามใหม่อีกครั้งในอีกสักครู่นะครับ 😊\n\n🌐 **ดูข้อมูลเพิ่มเติมได้ที่:** [วิทยาลัยเทคโนโลยีชลบุรี](https://techno-chon.ac.th/)\n📝 **ลงทะเบียนเรียนออนไลน์:** [คลิกที่นี่](https://www.techno-chon.ac.th/register_technochon/#/register)';
            } else if (err.message === 'QUOTA_EXHAUSTED') {
                errorMsg = 'ขออภัยครับ โควต้าการใช้งาน AI ประจำวันเต็มชั่วคราว สามารถดูข้อมูลการรับสมัครได้โดยตรงที่เว็บไซต์วิทยาลัยครับ 😊\n\n🌐 **ดูข้อมูลเพิ่มเติมได้ที่:** [วิทยาลัยเทคโนโลยีชลบุรี](https://techno-chon.ac.th/)';
            }
            const suggestions = getFollowUpSuggestions(message, errorMsg);
            const aiMsg = { role: 'ai', content: errorMsg, timestamp: Date.now(), suggestions };
            conv.messages.push(aiMsg);
            appendMessageBubble('ai', errorMsg, aiMsg.timestamp, true, suggestions);
            saveState();
        }

        state.isGenerating = false;
        scrollToBottom();
    }



    // --- Profile Modal ---
    function updateProfilePicUI() {
        if (state.userProfilePic) {
            DOM.profilePicPreview.style.backgroundImage = `url(${state.userProfilePic})`;
            DOM.profilePicPreview.style.backgroundSize = 'cover';
            DOM.profilePicPreview.style.backgroundPosition = 'center';
            if (DOM.profilePicInitials) DOM.profilePicInitials.style.display = 'none';
            if (DOM.profilePicRemove) DOM.profilePicRemove.style.display = 'block';
        } else {
            DOM.profilePicPreview.style.backgroundImage = 'none';
            if (DOM.profilePicInitials) {
                DOM.profilePicInitials.style.display = 'block';
                DOM.profilePicInitials.textContent = state.userName === 'คุณ' ? 'คุณ' : state.userName.substring(0, 3);
            }
            if (DOM.profilePicRemove) DOM.profilePicRemove.style.display = 'none';
        }
    }

    function openProfileModal() {
        DOM.profileModal.classList.add('active');
        DOM.userNameInput.value = state.userName === 'คุณ' ? '' : state.userName;
        updateProfilePicUI();
        setTimeout(() => DOM.userNameInput.focus(), 300);
    }

    function closeProfileModal() {
        DOM.profileModal.classList.remove('active');
    }

    async function saveProfile() {
        const name = DOM.userNameInput.value.trim();
        state.userName = name || 'คุณ';
        if (DOM.profileNameDisplay) {
            DOM.profileNameDisplay.textContent = state.userName === 'คุณ' ? 'ตั้งค่าโปรไฟล์' : state.userName;
        }
        saveState();

        if (state.userEmail) {
            const saveBtn = DOM.profileModalSave;
            if (saveBtn) {
                const originalText = saveBtn.textContent;
                saveBtn.disabled = true;
                saveBtn.textContent = 'กำลังบันทึก...';
                try {
                    const res = await fetch(`${SUPABASE_URL}?Gmail=eq.${encodeURIComponent(state.userEmail)}`, {
                        method: 'PATCH',
                        headers: {
                            'apikey': SUPABASE_ANON_KEY,
                            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ name: state.userName, profile_image: state.userProfilePic })
                    });
                    if (!res.ok) console.error('Failed to update profile on Supabase');
                } catch (e) { console.error(e); }
                saveBtn.disabled = false;
                saveBtn.textContent = originalText;
            }
        }

        closeProfileModal();
        showToast('บันทึกโปรไฟล์สำเร็จ ✓');

        document.querySelectorAll('.message-row.user .message-avatar').forEach(el => {
            if (state.userProfilePic) {
                el.innerHTML = `<img src="${state.userProfilePic}" alt="User" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
            } else {
                el.innerHTML = '';
                const avatarText = state.userName === 'คุณ' ? 'คุณ' : state.userName.substring(0, 3);
                el.textContent = avatarText;
            }
            el.title = state.userName;
        });
    }


    // --- Sidebar ---
    function toggleSidebar() {
        DOM.sidebar.classList.toggle('collapsed');
    }

    function closeSidebarMobile() {
        if (window.innerWidth <= 768) {
            DOM.sidebar.classList.add('collapsed');
            const overlay = document.querySelector('.sidebar-overlay');
            if (overlay) overlay.classList.remove('active');
        }
    }

    function openSidebarMobile() {
        DOM.sidebar.classList.remove('collapsed');
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
            overlay.addEventListener('click', closeSidebarMobile);
        }
        overlay.classList.add('active');
    }

    // --- Input Auto-resize ---
    function autoResize(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
    }

    // --- Input Area Visibility ---
    function showInputArea() {
        if (DOM.chatInputArea) {
            DOM.chatInputArea.classList.remove('input-area-hidden');
        }
    }

    function hideInputArea() {
        if (DOM.chatInputArea) {
            DOM.chatInputArea.classList.add('input-area-hidden');
            // reset textarea
            DOM.messageInput.value = '';
            DOM.messageInput.style.height = 'auto';
            DOM.sendBtn.disabled = true;
        }
    }

    // --- Suggestion Cards ---
    function bindSuggestionCards() {
        document.querySelectorAll('.suggestion-card').forEach(card => {
            card.addEventListener('click', () => {
                // ปุ่ม "อื่นๆ" — แสดงช่องพิมพ์แล้วโฟกัส
                if (card.classList.contains('suggestion-card--other') || card.id === 'otherQuestionBtn') {
                    showInputArea();
                    setTimeout(() => DOM.messageInput.focus(), 50);
                    return;
                }
                const prompt = card.dataset.prompt;
                if (prompt) {
                    DOM.messageInput.value = prompt;
                    sendMessage(prompt);
                }
            });
        });
    }

    // --- Event Bindings ---
    function bindEvents() {
        // Send message
        DOM.sendBtn.addEventListener('click', () => {
            sendMessage(DOM.messageInput.value);
        });

        // Speech Recognition
        let recognition = null;
        let isRecording = false;

        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = true;

            recognition.onstart = () => {
                isRecording = true;
                DOM.micBtn.classList.add('recording');
                DOM.messageInput.placeholder = "กำลังฟัง...";
            };

            recognition.onresult = (event) => {
                let finalTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    }
                }

                if (finalTranscript) {
                    DOM.messageInput.value = (DOM.messageInput.value + ' ' + finalTranscript).trim();
                    autoResize(DOM.messageInput);
                    DOM.sendBtn.disabled = !DOM.messageInput.value.trim();
                }
            };

            recognition.onerror = (event) => {
                console.error("Speech recognition error", event.error);
                stopRecording();
            };

            recognition.onend = () => {
                stopRecording();
            };
        } else {
            if (DOM.micBtn) DOM.micBtn.style.display = 'none';
        }

        function stopRecording() {
            if (isRecording && recognition) {
                recognition.stop();
                isRecording = false;
                DOM.micBtn.classList.remove('recording');
                DOM.messageInput.placeholder = translations[state.appLang || 'th'].input_placeholder;
            }
        }

        if (DOM.micBtn) {
            DOM.micBtn.addEventListener('click', () => {
                if (!recognition) return;
                if (isRecording) {
                    stopRecording();
                } else {
                    recognition.lang = state.appLang === 'en' ? 'en-US' : 'th-TH';
                    recognition.start();
                }
            });
        }

        // Theme Color & Language events
        if (DOM.colorSwatches) {
            DOM.colorSwatches.forEach(swatch => {
                swatch.addEventListener('click', (e) => {
                    const color = e.target.getAttribute('data-val');
                    if (color) {
                        state.themeColor = color;
                        applyThemeColor();
                        saveState();
                    }
                });
            });
        }

        if (DOM.langBtns) {
            DOM.langBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const lang = e.target.getAttribute('data-val');
                    if (lang) {
                        state.appLang = lang;
                        applyTranslations();
                        saveState();
                    }
                });
            });
        }

        DOM.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(DOM.messageInput.value);
            }
        });

        DOM.messageInput.addEventListener('input', () => {
            autoResize(DOM.messageInput);
            DOM.sendBtn.disabled = !DOM.messageInput.value.trim();
        });

        // Sidebar
        DOM.sidebarToggle.addEventListener('click', toggleSidebar);
        DOM.menuBtn.addEventListener('click', () => {
            if (DOM.sidebar.classList.contains('collapsed')) {
                openSidebarMobile();
            } else {
                closeSidebarMobile();
            }
        });

        // New chat
        DOM.newChatBtn.addEventListener('click', () => {
            state.activeConversationId = null;
            showWelcomeScreen();
            renderHistory();
            closeSidebarMobile();
            hideInputArea();
        });

        // Suggestion cards
        bindSuggestionCards();

        // Profile Modal
        if (DOM.profilePicInput) {
            DOM.profilePicInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        let width = img.width;
                        let height = img.height;
                        const maxSize = 200;

                        if (width > height && width > maxSize) {
                            height *= maxSize / width;
                            width = maxSize;
                        } else if (height > maxSize) {
                            width *= maxSize / height;
                            height = maxSize;
                        }

                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);

                        state.userProfilePic = canvas.toDataURL('image/jpeg', 0.8);
                        updateProfilePicUI();
                    };
                    img.src = event.target.result;
                };
                reader.readAsDataURL(file);
            });
        }

        if (DOM.profilePicRemove) {
            DOM.profilePicRemove.addEventListener('click', () => {
                state.userProfilePic = null;
                if (DOM.profilePicInput) DOM.profilePicInput.value = '';
                updateProfilePicUI();
            });
        }

        if (DOM.profileBtn) DOM.profileBtn.addEventListener('click', openProfileModal);
        if (DOM.profileModalClose) DOM.profileModalClose.addEventListener('click', closeProfileModal);
        if (DOM.profileModalCancel) DOM.profileModalCancel.addEventListener('click', closeProfileModal);
        if (DOM.profileModalSave) DOM.profileModalSave.addEventListener('click', saveProfile);

        if (DOM.profileModal) {
            DOM.profileModal.addEventListener('click', (e) => {
                if (e.target === DOM.profileModal) closeProfileModal();
            });
        }

        if (DOM.userNameInput) {
            DOM.userNameInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') saveProfile();
            });
        }

        // Theme Toggle
        if (DOM.themeToggle) {
            DOM.themeToggle.addEventListener('click', () => {
                const html = document.documentElement;
                const currentTheme = html.getAttribute('data-theme');
                const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

                html.setAttribute('data-theme', newTheme);
                localStorage.setItem('tonkla_theme', newTheme);
                updateThemeIcon(newTheme);
                showToast(newTheme === 'dark' ? 'เปลี่ยนเป็นธีมมืดแล้ว 🌙' : 'เปลี่ยนเป็นธีมสว่างแล้ว ☀️');
            });
        }

        // Responsive sidebar
        if (window.innerWidth <= 768) {
            DOM.sidebar.classList.add('collapsed');
        }

        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                DOM.sidebar.classList.remove('collapsed');
                const overlay = document.querySelector('.sidebar-overlay');
                if (overlay) overlay.classList.remove('active');
            }
        });
    }

    // --- Theme ---
    function updateThemeIcon(theme) {
        const sunIcon = document.querySelector('.theme-icon-sun');
        const moonIcon = document.querySelector('.theme-icon-moon');
        if (sunIcon && moonIcon) {
            if (theme === 'dark') {
                sunIcon.style.display = 'block';
                moonIcon.style.display = 'none';
            } else {
                sunIcon.style.display = 'none';
                moonIcon.style.display = 'block';
            }
        }
    }

    function loadSavedTheme() {
        const savedTheme = localStorage.getItem('tonkla_theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);
    }

    // --- Weather Widget ---
    const weatherDOM = {
        time: $('#weatherTime'),
        icon: $('#weatherIcon'),
        temp: $('#weatherTemp')
    };

    function updateTime() {
        if (!weatherDOM.time) return;
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        weatherDOM.time.textContent = `${hours}:${minutes}`;
    }

    async function fetchWeather() {
        if (!weatherDOM.temp) return;
        try {
            // Chonburi Coordinates
            const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=13.3611&longitude=100.9847&current_weather=true');
            const data = await res.json();
            const temp = Math.round(data.current_weather.temperature);
            const code = data.current_weather.weathercode;

            weatherDOM.temp.textContent = `${temp}°C`;

            let icon = '☁️';
            if (code === 0) icon = '☀️';
            else if (code === 1 || code === 2 || code === 3) icon = '⛅';
            else if (code >= 45 && code <= 48) icon = '🌫️';
            else if (code >= 51 && code <= 67) icon = '🌧️';
            else if (code >= 71 && code <= 77) icon = '❄️';
            else if (code >= 80 && code <= 82) icon = '🌦️';
            else if (code >= 95 && code <= 99) icon = '⛈️';

            weatherDOM.icon.textContent = icon;
        } catch (e) {
            console.error('Failed to fetch weather', e);
        }
    }

    function initWeatherWidget() {
        if (!weatherDOM.time) return;
        updateTime();
        setInterval(updateTime, 60000);
        fetchWeather();
        setInterval(fetchWeather, 30 * 60000);
    }

    // --- Paw Trail Gimmick ---
    function initPawTrail() {
        let lastX = 0;
        let lastY = 0;
        const distanceThreshold = 50;
        let counter = 0;

        document.addEventListener('mousemove', (e) => {
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance > distanceThreshold) {
                createPaw(e.clientX, e.clientY, dx, dy, counter);
                lastX = e.clientX;
                lastY = e.clientY;
                counter++;
            }
        });
    }

    function createPaw(x, y, dx, dy, counter) {
        const paw = document.createElement('div');
        paw.className = 'paw-trail';
        paw.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="var(--primary-500)" d="M12 4c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-5 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-5 5c-3.3 0-6 2.7-6 6 0 2.2 1.8 4 4 4h4c2.2 0 4-1.8 4-4 0-3.3-2.7-6-6-6z"/></svg>`;

        const angle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        const offset = (counter % 2 === 0) ? 12 : -12;

        const rad = Math.atan2(dy, dx) + Math.PI / 2;
        const offsetX = Math.cos(rad) * offset;
        const offsetY = Math.sin(rad) * offset;

        paw.style.left = `${x + offsetX}px`;
        paw.style.top = `${y + offsetY}px`;
        paw.style.setProperty('--paw-angle', `${angle}deg`);

        document.body.appendChild(paw);

        setTimeout(() => {
            paw.remove();
        }, 1500);
    }

    function init() {
        loadSavedTheme();
        applyThemeColor();
        applyTranslations();
        bindEvents();
        renderHistory();
        initWeatherWidget();
        initPawTrail();

        // If we have an active conversation, load it
        if (state.activeConversationId) {
            loadConversation(state.activeConversationId);
        }

        if (DOM.profileNameDisplay) {
            DOM.profileNameDisplay.textContent = state.userName === 'คุณ' ? 'ตั้งค่าโปรไฟล์' : state.userName;
        }

        // Focus input
        DOM.messageInput.focus();
    }

    // Start
    document.addEventListener('DOMContentLoaded', init);

    // Register Service Worker for PWA
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(registration => {
                    console.log('ServiceWorker registration successful with scope: ', registration.scope);
                })
                .catch(err => {
                    console.log('ServiceWorker registration failed: ', err);
                });
        });
    }

    // Public API
    return { copyCode };
})();
