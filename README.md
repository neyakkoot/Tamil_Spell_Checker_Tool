# தமிழ் பிழைதிருத்தி | Tamil Proofreader

[![GitHub Pages](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2ea44f?style=for-the-badge&logo=github)](https://neyakkoot.github.io/Tamil_Spell_Checker_Tool/)
[![License](https://img.shields.io/badge/License-Open%20Source-blue?style=for-the-badge)](#credits-and-source-basis)
[![Client-Side](https://img.shields.io/badge/Privacy-100%25%20Browser--Side-orange?style=for-the-badge)](#features)

**இணைய வழி நேரடிப் பயன்பாடு (Live Demo):** [https://neyakkoot.github.io/Tamil_Spell_Checker_Tool/](https://neyakkoot.github.io/Tamil_Spell_Checker_Tool/)

GitHub Pages-இல் இயங்கும் வகையில் உருவாக்கப்பட்ட எளிய, விரைவான தமிழ் முதன்மை (Tamil-first) உலாவி வழிச் சொற்பிழைதிருத்தி. இதனுடைய இடைமுகமும் அடிப்படை அகராதியும் **தமிழிணைய பிழைதிருத்தி (Tamilinaiya Spellchecker)** பயனர் கையேடுகள் மற்றும் மூலத் தொகுப்பின் அடிப்படையில் வடிவமைக்கப்பட்டுள்ளன.

---

## ✨ சிறப்பம்சங்கள் (Features)

* **தூய்மையான தமிழ் இடைமுகம்:** கணினி, கைபேசி என அனைத்துத் திரைகளுக்கும் பொருந்தும் எளிய வடிவமைப்பு.
* **உலாவி வழிச் சரிபார்ப்பு (100% Privacy):** நீங்கள் தட்டச்சு செய்யும் உரை எந்த வெளிச் சேவையகத்திற்கும் (Server) அனுப்பப்படுவதில்லை; அனைத்தும் உங்கள் உலாவியிலேயே (Client-side) இயங்குகின்றன.
* **பெரிய அடிப்படை அகராதி:** வழங்கப்பட்ட `DB.json` கோப்பிலிருந்து பிரித்தெடுக்கப்பட்ட **39,843 தமிழ் அகராதிப் பதிவுகள்** (`dictionary.json`).
* **திருத்தப் பரிந்துரைகள்:** எழுத்து இடைவெளிப் பொருத்தம் (Edit-distance / Levenshtein matching) மற்றும் மாதிரித் திருத்த விதிகளின் அடிப்படையில் உடனடிப் பரிந்துரைகள்.
* **தனிப்பயன் தவிர்ப்பு:** நடப்பு அமர்வில் (Session) குறிப்பிட்ட சொற்களைப் பிழையில்லை எனப் புறக்கணிக்கும் (Ignore) வசதி.
* **கோப்பு மேலாண்மை:** `.txt` / `.md` கோப்புகளைத் திறத்தல், திருத்திய உரையை நகலெடுத்தல் மற்றும் UTF-8 உரையாகப் பதிவிறக்கம் செய்தல்.

---

## 🚀 கணினியில் இயக்குவது எப்படி? (Run Locally)

`index.html` கோப்பை நேரடியாக நவீன உலாவியில் திறக்கலாம். இருப்பினும், JSON அகராதி சரியாகச் செயல்பட உள்ளூர்ச் சேவையகம் (Local Static Server) வழியாக இயக்குவது சிறந்தது:

```bash
python -m http.server 8000
