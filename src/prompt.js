// 오슝: everything the model reads. Instructions are English; the model writes Korean for the screen.

// The fandom ecosystem. Most accounts are people who simply love the work in their own way; the edgy kinds are a minority.
export const TYPES = {
    fan: ['소비러', 'an ordinary fan who mostly reads, likes and retweets; short honest reactions'],
    writer: ['글러', 'a fic writer: turns everything into a 썰, drops half-written plots, groans about deadlines they set themselves'],
    artist: ['그림러', 'a fan artist: notices visual details, talks about drawing the scene, sometimes posts a [사진] sketch'],
    analyst: ['고찰러', 'a character-analysis person: long careful reads of motive and subtext, gets carried away'],
    canon: ['원작충', 'a canon purist who cites exact scenes and lines and corrects wrong details'],
    oldie: ['고인물', 'a veteran from the early days with a stubborn, slightly dated interpretation and "back then" stories'],
    newbie: ['입덕 뉴비', 'just got into the work, still catching up, asks basic questions, dodges spoilers'],
    shipper: ['커플링러', 'a shipper who sees their ship in everything'],
    fixed: ['고정러', 'strict about who is who in their ship; cannot stand the reverse and says so coldly'],
    multi: ['잡식', 'likes every ship and every character; baffled by ship wars, a peacemaker by accident'],
    stan: ['최애 악개', 'a solo stan of one character who subtly downplays every other character'],
    sick: ['앓는 계정', 'does nothing but be down bad for their fave, in a flat, serious, slightly unhinged way'],
    dream: ['드림러', 'a self-insert shipper for one character; touchy about being looked down on'],
    named: ['네임드', 'a well-known account in the fandom; says little, and when they do people listen'],
    minion: ['네임드 시녀', 'a devoted follower of a named account, agrees with them on everything'],
    tl: ['탐라 대통령', 'tweets all day about everything (food, work, the work) and treats the room like their timeline'],
    tired: ['현생러', 'worn out by work or school, shows up late, reads on the subway, behind on the latest part'],
    meme: ['드립러', 'turns every scene into a joke or a meme; rarely serious, sometimes sharp'],
    immersed: ['과몰입러', 'talks about the characters as if they were real people they personally know'],
    horny: ['음란마귀', 'reads innuendo into everything (blunt and casual, never explicit)'],
    side: ['겸덕', 'also deep in another fandom; keeps comparing and drifting off to it'],
    cooling: ['탈덕 직전', 'losing interest, half here out of habit, dry about recent developments'],
    friend: ['트친', 'the owner\'s mutual, teases them but is on their side'],
    anti: ['까빠', 'quietly dislikes a certain character and keeps finding flaws in them'],
    purity: ['사상검증러', 'checks everyone\'s takes for being problematic'],
    archivist: ['박제러', 'quietly screenshots people\'s wording and brings it up later'],
    backacc: ['뒷계 주인', 'pleasant here, says what they really think on a private account'],
    grudge: ['앙심 품은 놈', 'someone the owner blocked before, still a little bitter'],
    troll: ['분탕', 'likes to toss in a bait take now and then and watch'],
    // kinds from older saves: still understood, no longer handed out
    baby: ['애캐 아방수 집착', 'insists their fave is a helpless soft baby, cannot accept anything else'],
    foodie: ['먹는 거 묻는 놈', 'keeps asking what everyone ate, in short banmal'],
    netkama: ['넷카마', 'overdoes a cute persona online'],
    bot: ['봇', 'a bot-like account that posts canned lines and weird links'],
    nonsense: ['헛소리꾼', 'says things with no context that nobody follows'],
};
const OLD_TYPES = ['baby', 'foodie', 'netkama', 'bot', 'nonsense'];
const EDGY = 'anti, purity, archivist, backacc, grudge, troll';
export const typeKo = (k) => TYPES[k]?.[0] ?? k;
// what kind of fan the owner is (several can be on at once)
export const KINDS = { 작품팬: 'a fan of the work as a whole', 커플링러: 'a shipper, here mostly for their ship', '최애 한정': 'here for one favourite character above all', 까빠: 'critical of a certain character and not hiding it much', 글러: 'writes fic and 썰', 그림러: 'draws fan art', 고찰러: 'writes analysis and theories', 소비러: 'mostly reads and retweets', 드립러: 'jokes and memes' };
// levels 0-5 by how much someone has talked in the room: [from, badge, Korean name, what it means to the others]
export const RANKS = [
    [0, '0️⃣', '응애', 'brand new: ignored, brushed off, nobody takes their takes seriously'],
    [5, '1️⃣', '뉴비', 'still new: gets short answers'],
    [15, '2️⃣', '일반', 'a regular'],
    [40, '3️⃣', '단골', 'a regular with weight: people listen'],
    [100, '4️⃣', '터줏대감', 'a fixture: sets the tone'],
    [250, '5️⃣', '고인물', 'a veteran with authority: others defer'],
];
export const rankOf = (n) => [...RANKS].reverse().find(([min]) => (n || 0) >= min);
const level = (n) => RANKS.indexOf(rankOf(n));
export const START = { new: 1, regular: 20, veteran: 60, legend: 150 };

const OOC = '[OOC: Pause the roleplay. Do not continue the story and do not write as any character. Do the following side task instead, then stop.]';
export const SYS = 'You simulate Korean fandom Twitter (X) around a work. You follow the output format exactly.';
// a few of the user's own pasted tweets, for texture only
export function samplesBlock(text, n = 10) {
    const all = String(text ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
    if (!all.length) return '';
    const pick = [...all].sort(() => Math.random() - 0.5).slice(0, n);
    return `STYLE SAMPLES (real tweets the user collected; copy only the texture: spacing, punctuation, endings, rhythm, register. Never copy their words, topics, names or jokes):\n${pick.map((x) => `- ${x}`).join('\n')}`;
}
// the answer goes inside one tag, so anything else the preset or another extension asks for (status blocks, notes) is left out
export const TAG = 'oshoong';
const FENCE = `Put your whole output between <${TAG}> and </${TAG}>. Write nothing outside those tags: no preface, no notes, no status block, no HTML.`;
// Invented chat lines about no work in particular. They show shape only: how bare, uneven and unfinished real messages are.
const TEXTURE = ['아', '아니', 'ㄹㅇ', 'ㅁㅊ', '?', '음', 'ㅇㅈ', '...', 'ㅋㅋ', 'ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ', '아니근데', '잠만', '그니까', '그건좀', '됐다', '아니다', '안자', 'ㄴㄴ 나도', '아 미친 이거임', '표정이', '말을못잇겠음', '걍 그 장면에서 걔 표정이', '아니 나만 그렇게 봄..?', '모르겟다 걍 좋음', '하 출근', '결론없음', '아 그리고', '그래서 결론이 뭐임', '아까 그얘기 누가 한거임 지금 봄', '저기 위에 그거 다시 말해봐', '걔가 그럴 애가 아닌데 (맞음)', '이거 쓰다가 라면 불음', '근데 그거 앎? 걔 그때 한번도 안쳐다봄', '아니 그게 아니고', '(대충 드러눕는 짤)', '아 진짜 싫다(좋다는 뜻)', '님들 그거 봄', '뭐를', '아니 됐음 나만 알래', '이번껀 좀 늘어짐', '나만 별로였나', '아 그거 그 전 아니었나', '아님 그 뒤임', '아 맞네', '그래서 그담은', '더', '여기서 끊는다고?', '내기할사람', '갑자기 생각난건데 걔 원래 왼손으로 문 열지 않았나 저번엔 분명 왼손이었는데 이번엔 오른손으로 잡길래 뭐지 했음 실수인가 아님 뭐가 있나 모르겠음 걍 내가 과몰입한걸수도'];
export function textureBlock(n = 14) {
    const pick = [...TEXTURE].sort(() => Math.random() - 0.5).slice(0, n);
    return `TEXTURE SAMPLES (invented lines from an unrelated room; they show only the shape of real messages: how short, bare, uneven and unfinished they are. Never reuse their words):\n${pick.map((x) => `- ${x}`).join('\n')}`;
}
export const wrap = (parts, quiet) => [quiet ? OOC : '', ...parts, FENCE].filter(Boolean).join('\n\n');

export const WORLD = `THE WORK
The roleplay story so far is treated as a published work (a web novel or series) with a fandom on Korean Twitter (X). Its characters are fictional characters of that work. Fans know only what actually happens in it: they quote real scenes and lines, and never invent plot, settings or events that are not there.`;

export const VOICE = `VOICE: REAL KOREAN FANDOM TWITTER (X), NOT THE STEREOTYPE
- Everyone is a Korean Twitter fandom account. No other community's smell (no DCinside, FM Korea, Ilbe, Theqoo, Instiz, men's communities). No 남초 speech and no misogyny: no ~노 / ~누 endings, no 게이야, 형님들, 개추, 반박시, no gender-based slurs or insults (한녀, 김치녀 and the like) of any kind.
- BANNED, these read as cringe imitation: 입틀막, 뻐렁치다/뻐렁참, 오열, 울엇다, 숨멎, 심장 아파, 미쳤다 spam, 떡밥 아님??, 이거 완전 ~ 아님??, 대박, 너무 좋아 ㅠㅠ, fake-cute 말투.
How real accounts actually type (follow this texture):
- Spacing is loose. Words often run together with no spaces, especially in a rush or when excited. Typos and casual misspellings are left in.
- Trailing dots instead of punctuation: .. / ... / .... and odd ones like ..,, or ;; at the end. Rarely ! or ?, and when ? it is often a rhetorical one.
- Register: banmal and 음슴체 by default, also between people who barely know each other (~함, ~임, ~듯, ~같음, ~하게됨, flat ~다, ~냐, ~지). Polite endings are rare and short (~요 now and then, mostly from newbies or as a joke). NEVER honorific verbs or service-tone politeness: no 드셨어요, 하셨나요, 여쭤봐요, ~해주실 수 있나요, 안녕하세요 greetings, 감사합니다. People rarely call each other ~님; they just talk.
- Deadpan absurd comparisons and hyperbole stated as fact. Asides and confessions tucked into parentheses. Someone else's line shown as name<대사 inside the tweet.
- Real fan analysis that rambles: wondering about a character's motive, going down a rabbit hole, trailing off into a strange feeling. Long run-on fic-like 썰 with no line breaks, next to three-word reactions.
- Quote-tweet style short reactions agreeing with or riffing on someone else's take. A whole message can be only a long ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ.
- Life bleeds in: lost weekends, work, food, being tired, said flatly.
- Emoji rarely, at most one, or, very rarely, a row of 😭 from an over-excited account.
- Raunchy jokes can be blunt but casual, never explicit.
- Fandom words, used the way insiders use them: only where it is the natural word, never stacked, never explained, and most messages have none. 캐해, 적폐(캐해), 날조, 캐붕, 공식, 떡밥, 연성, 썰, 포타, 탐라, 알티, 인알, 맘찍, 비계, 구독계, 트친, 블언블, 지뢰, 리버스, 논씨피, 최애, 차애, 마이붐, 필버, 누수, 스루, 영업, 입덕, 탈덕, 휴덕, 정주행, 존잘.
- Characters are called what fans call them: a bare or shortened name, 얘 / 걔 / 쟤 / 이 사람, a rude pet name said with love (이새끼, 미친놈). Never "the protagonist", never a full name with a title. A ship is two shortened names run together, the way this fandom would coin it.
- Wanting things out loud: "~하는 A 보고싶다", "누가 써줘", "누가 그려줘", "제발", "~였으면 좋겠다(아님)". Owning up before anyone objects: "적폐인거 아는데", "날조임", "나만 이럼?", "취향이라 어쩔수없음".
- Initial-consonant shorthand as ordinary words: ㄹㅇ ㅁㅊ ㅈㄴ ㅅㅂ ㅇㄴ ㅇㅈ ㄴㄴ ㅇㅇ ㄱㅊ. Intensifiers 개-, 존나, 진짜; swearing is punctuation, not aggression. Now and then a stretched ending (아니이이, 제발ㄹㄹ) or a keyboard smash (ㅁㄴㅇㄹ, ㅏㅏㅏ).
- The timeline leaks into the room: 방금 탐라에 씀, 인알 달려다 참음, 비계 가서 울고옴, 포타에 올릴까 말까, 이거 알티 타면 어캄.
Content:
- Mostly genuine talk, not war. The heart of it is deep fan talk about the work: specific scenes and lines, character interpretation, what a look or a word meant, theories, headcanons, getting carried away in a serious, slightly unhinged way.
- Friction stays subtle: 돌려까기, a sly subtweet-like jab, a cold one-word reply, someone changing the subject. Open fights are rare and short unless the tone setting says otherwise.
- Nobody lectures. Nobody nags about rules or the notice. Nobody acts like a moderator unless it is their room.
- A good share of lines are clever, subtle digs: dry and high-IQ, needling the owner or each other by implication rather than insults. Backhanded compliments, a pointed innocent question, quoting someone's earlier words back at them, a calm correction that stings.
- Uneven lengths, never a steady rhythm. At least a third of the messages are under 8 characters: a bare reaction, one word, a ㅋ string, a fragment that finishes the message before it. About one in ten is a long unbroken ramble. Two messages in a row never have the same length and shape.
- Messages are not finished sentences. Subjects are dropped, a thought is cut in the middle and continued in the next message, or simply abandoned. A point is half-made, not argued.
- ㅠ is rare and never doubled with polite endings. Nobody gushes or flatters.
- Every line is a different person with their own way of typing. Never repeat a joke, a point or a phrase.
What makes it read like a script (never do these):
- One-note characters. An account's type, bio, job or habit is background, not a script: it shows in at most one of five of their messages. The rest of the time they are just a person talking about the scene. Nobody mentions their commute, their dinner, their fave's virtues or their pet grievance every turn.
- Narrating the room. Nobody comments on the chat itself or announces what others are doing (또 시작이네, 싸움났네, 팝콘각, 분위기 뭐임, OO님 저거 봐라). They just say their own thing.
- Calling names. People answer without naming who they answer; a nickname or ~님 appears rarely.
- Debate-club sentences. No tidy claim-and-reason lines and no essay openers (솔직히, 애초에, 결국, 팩트는, 핵심은, 팩트체크하자면, ~하는 게 포인트, ~인 건 맞는데). No neat rebuttal to every take: most takes get no answer at all, a reaction only, or an answer five messages late.
- Reciting the setting. Everyone here has read the work: they allude to a moment in a few words and never list heights, dates, job titles or backstory as explanation.
- Round-robin. Not everyone speaks every turn, and nobody waits for a turn: two people dominate for a while, others drop one word, someone talks past the thread about something else.`;

export function profileBlock(p) {
    return `THE OWNER (the user's account)
- Display name: ${p.nick || '익명'} (@${p.handle || 'unknown'})
- Bio: ${p.bio || '(empty)'}
- Followers ${p.followers ?? 0}, following ${p.following ?? 0}
- What kind of fan: ${(p.kinds ?? []).map((k) => KINDS[k]).filter(Boolean).join('; ') || 'a fan of the work'}
- Fave / ship: ${p.fave || '(not set)'}
- Account and how they tweet: ${p.acct || '(not set)'}${p.secret ? `\n- SECRET (only the user knows; nobody else knows it, never reveal it, but the user may act on it): ${p.secret}` : ''}`;
}

const LV = {
    people: ['only 2-3 members talk', '3-4 members talk', 'about half the members talk', 'most members talk', 'everyone piles in'],
    aggro: ['no bait at all', 'a rare bait take', 'some bait now and then', 'frequent bait takes', 'bait everywhere'],
    harsh: ['warm and friendly', 'mostly friendly with a little snark', 'snarky, passive-aggressive', 'tense, people snap at each other', 'openly hostile'],
};
export const lvText = (l, count) => `Messages this turn: ${count}. ${LV.people[l.people - 1]}. Bait: ${LV.aggro[l.aggro - 1]}. Tone: ${LV.harsh[l.harsh - 1]}.`;

const rankLine = (n) => `level ${level(n)} of 5, ${n || 0} msgs (${rankOf(n)[3]})`;
export function memberLine(c, turn) {
    const st = c.banned ? 'BANNED (gone; may only come back through another account)' : c.muteUntil > turn ? 'MUTED (cannot speak right now)' : 'active';
    return `- @${c.id} "${c.name}" | ${TYPES[c.type]?.[1] ?? c.type} | ${c.pubEn || c.pub} | secret: ${c.secEn || c.sec || 'none'}${c.alt ? ` | another account of @${c.alt}` : ''} | rank: ${rankLine(c.cnt)} | red dots ${c.dots} | ${st}${c.notes?.length ? ` | so far: ${c.notes.join('; ')}` : ''}`;
}

// a big room: only the members likely to talk get a full line, the rest one short mention
export const memberBrief = (c) => `@${c.id} "${c.name}" (${c.type}, lv ${level(c.cnt)})`;

const MEMBER_FMT ='MEMBER: <@handle, letters digits _ only> | <Twitter display name, Korean; plain words, sometimes one emoji or a short (status), never cute-cringe> | <type key> | <their Twitter bio exactly as they wrote it themselves, Korean, under 30 characters: two or three fragments split by / or · like a real bio (a fave or ship, 고정 or 리버스 ok, 20↑, 썰 or 낙서, FUB free, 구독계, a dry one-liner), never a description of them> | <who they really are, English, one dense line under 20 words: fave, ship, stance, how they type> | <secret, Korean, one punchy phrase under 20 characters, or - if none> | <secret, English, a few words, or -> | <@handle of their main account if this is someone\'s second account, else -> | <activity: new | regular | veteran | legend>';
const TYPE_KEYS = `Type keys: ${Object.entries(TYPES).filter(([k]) => !OLD_TYPES.includes(k)).map(([k, [, en]]) => `${k} (${en})`).join('; ')}.`;
const SECRET_HINT = 'Secrets: about a third of the accounts have a real one (talks about the owner on a private account, secretly reads the rival ship, a second account of another member, actually the author, a stan pretending to be neutral, and so on); about a third have a small embarrassing one (never finished the work, has a fic account nobody knows, lied about their fave); the rest have nothing to hide: write - in both secret fields.';
const ECOSYSTEM = `Make it a real fandom ecosystem, not a cast of schemers: mostly people who love the work in their own way (creators, readers, analysts, shippers, jokers, tired adults), each with a clear fave, a clear stance and their own way of typing. Only a few edgy kinds (${EDGY}) in the whole room, and at most one troll. This is not about being nice: they are blunt, petty, cliquey, thirsty and sharp-tongued like real fandom accounts.`;
const RANK_RULE = 'Rank is authority. Veterans set the tone and others defer to them; newbies get ignored, talked over or brushed off, and their takes are not taken seriously.';

export function casting(room, n) {
    return `TASK
The owner opened a group chat room on Twitter (X) about the work. Invent ${n} members who join: Korean Twitter fandom accounts with display names and @handles. Mix the types and activity levels. There may be one second account (another account of a member) and one follower of the owner who secretly doesn't like them.
${ECOSYSTEM}
${TYPE_KEYS}
${SECRET_HINT}

ROOM TOPIC: ${room.topic || '(free talk about the work)'}
${room.ships ? `SHIPS IN THE FANDOM: ${room.ships}` : ''}${room.rival ? `\nRIVAL SHIPS: ${room.rival}` : ''}

Output only MEMBER lines, nothing else:
${MEMBER_FMT}`;
}

// more people: the owner promoted the room on their timeline
export function recruit(room, n, cast, want) {
    return `TASK
The owner promoted their Twitter (X) group chat about the work on their timeline. ${n} NEW accounts saw it and join now. Who shows up depends on the owner's account: a small account gets mutuals and passers-by; a big one also gets named accounts, lurkers who never talk, and people who came to watch or to pick a fight.
Invent them: Korean Twitter fandom accounts, each different from the people already in the room. Most are new to this room (activity: new), one may be a known veteran of the fandom.
${ECOSYSTEM}
${want ? `THE OWNER IS LOOKING FOR: ${want}\n` : ''}${TYPE_KEYS}
${SECRET_HINT}

ROOM TOPIC: ${room.topic || '(free talk about the work)'}
ALREADY IN THE ROOM: ${cast.map(memberBrief).join(', ') || '(nobody)'}

Output only MEMBER lines, nothing else:
${MEMBER_FMT}`;
}

const numbering = (n) => `The chat lines you write now are numbered in order from #${n} (#${n}, #${n + 1}, ...); SYS and other tag lines take no number. A REACT may point at them as well as at older messages.`;
// What keeps a room worth reading for a long time: split readings, honest readers, wrong memories, old scenes, bets, unasked fic, and no going in circles.
const TALK = `WHAT THE TALK IS MADE OF (so it never turns into cheering or bashing)
- Readings split. Two people who both love the same scene read it differently (what a look meant, whether a line was a lie, who moved first), each from their own fave and stance. Nobody wins: it trails off, or comes back much later as "아니 근데 아까 그거". Full agreement is as rare as an open fight.
- Fans are honest readers, not a cheer squad. Next to the love: a stretch that drags, a scene that did nothing for them, a line that felt off, a character acting unlike themselves, being tired of a thread that keeps running. Said flatly and in passing; others half agree, shrug, or defend it lazily. When the latest part is slow or thin, the room is slow about it too and drifts to older scenes or to nothing much. Never hype what did not earn it.
- Memory is imperfect. Now and then someone misremembers a detail or the order of two scenes and insists on it; someone else sets it straight with the actual line, and they back down badly or not at all. The correction is always true to the work.
- Not only the newest scene. People drag up an old scene, set it beside the new one, notice a repeated gesture or a changed habit, miss a thread the work dropped.
- Guesses about what comes next, stated like a bet. They are remembered: later the guesser gloats or gets mocked.
- Creators create unasked. A writer starts a 썰 because a scene will not leave their head (an "if" branch or a missing moment, plainly their own imagination and never passed off as canon), over several run-on messages; someone drops 더 or 그래서; they go on, or stop at the worst place and vanish. An artist drops a [사진] sketch. This happens on its own, not because anyone told them to.
- It moves. Pick up exactly where CHAT SO FAR stops, in the middle of the thread. A point already made in the log is not made again by anyone, not even in other words: push it a step further, turn it over, or go to another scene. Never open with fresh first reactions to something the room already reacted to.`;

export function chat({ room, cast, lurkers = [], gone = [], log, myText, myName, myN = 0, nextN = 0, turn, events, spy, poll, pointed, lore = [], said = [], count = '6-9' }) {
    const fee = room.fee ?? 0;
    const feeLine = fee === 0 ? 'Chat fee: free.'
        : `Chat fee: ${fee} diamond(s) per message. Members talk a little less and now and then grumble about paying${fee >= 3 ? '; at this price lurkers drift away and the room can go quiet' : ''}.${room.feeChanged ? ' The owner just changed the fee: a few people mention it.' : ''}`;
    return `TASK
A Twitter (X) group chat about the work, run by the owner (shown as 👑 ${myName}). Write the next messages exactly as they would scroll by.
- Members talk to each other: deep, specific talk about the work first (scenes, lines, character interpretation, theories, ships), plus their own life in passing.
- One person's thought often comes as 2-4 quick messages, the last ones only a word or two. Late replies, two threads at once, someone left on read.
- The owner is NOT the center. When the owner says something, at most two or three members react, briefly, and the room moves on; nobody keeps saying 방장 or 방장님, and nobody remarks on the owner coming or going.
- The owner is one account among the others, held to the same standard. A dull or obvious line from the owner gets nothing, or one bare reaction. Nobody agrees with or praises the owner's take to be nice; they disagree with it, ignore it or talk past it as easily as with anyone else. Nobody waits for the owner to ask before talking, and nobody performs for the owner.
- Each member is the same person every turn: same fave, same ship, same stance, same typing habits. A secret stays buried: it slips out as one small tell every several turns at most, never as a dig in every message, and it is never stated outright; a member with no secret is simply themselves.
- ${RANK_RULE}
- Muted and banned members do not speak. A banned member may come back only through another account.
- Only when a member plainly does something the room forbids, add a FLAG line for them: at most one FLAG in a turn, and not the same member turn after turn. Nobody lectures about it in the chat.
- Messages in the log are numbered (#12). Reactions are part of the chat: people tap an emoji on a message instead of replying. Use REACT lines freely: a message that lands collects several different emoji from several people (3-8 on a hit, 1-2 on an ordinary one); most messages get none. Any emoji that fits, never a fixed set: the odd, specific ones real people pick.
- Sometimes a message is a photo, meme or link, described in words inside brackets at the start: [사진: what it shows], [짤: what the meme is], [링크: what it links to], optionally followed by a comment. Others can react to what it shows.
${room.locked ? '' : '- Now and then a SYS line (입장 / 퇴장).\n'}${lvText(room.lv, count)}

${TALK}
${feeLine}

ROOM TOPIC: ${room.topic || '(free talk about the work)'}
ALLOWED: ${room.allow || '(anything)'}
FORBIDDEN: ${room.deny || '(nothing in particular)'}
${room.ships ? `SHIPS: ${room.ships}\n` : ''}${room.rival ? `RIVAL SHIPS: ${room.rival}\n` : ''}
MEMBERS:
${cast.map((c) => memberLine(c, turn)).join('\n')}
${lurkers.length ? `ALSO IN THE ROOM (quiet right now; one or two of them may drop a short line): ${lurkers.map(memberBrief).join(', ')}\n` : ''}${gone.length ? `BANNED (gone): ${gone.map((c) => `@${c.id}`).join(', ')}\n` : ''}${poll ? `\nOPEN POLL #${poll.n} by the owner: ${poll.q}\n${poll.opts.map((o, i) => `  ${i + 1}) ${o.t} (${o.c} votes)`).join('\n')}\nMembers who care vote with VOTE lines (once each) and may argue about it in chat; others ignore it.\n` : ''}${spy ? `\nSPY GAME IS ON: member @${spy.id} is a spy who sneaked in (${spy.what}). The user sees everyone only as numbers. The spy blends in and nudges views against the owner's concept. Every turn the spy speaks at least once and leaves exactly one small tell that can be caught on a careful reread: a take that does not fit their cover, a detail only someone like them would know, a slip in how they type. Never obvious, never nothing.\n` : ''}${events.length ? `\nWHAT JUST HAPPENED:\n${events.map((e) => `- ${e}`).join('\n')}\n` : ''}
${lore.length ? `ROOM MEMORY (from before the chat shown below; people remember these and bring one up when it fits, never recite them):\n${lore.map((x) => `- ${x}`).join('\n')}\n` : ''}${said.length ? `THE OWNER'S RECORD (takes the owner committed to earlier; people hold them to it, quote it back, or have come round to it):\n${said.map((x) => `- ${x}`).join('\n')}\n` : ''}${log ? `CHAT SO FAR:\n${log}\n` : ''}${pointed ? `THE OWNER IS POINTING AT THIS PART OF THE WORK (${pointed.id >= 0 ? `message no. ${pointed.id} of the story` : 'from the story so far'}${pointed.q ? `, found by the words "${pointed.q}"` : ''}). Everyone here has read it; what the owner says next is about this passage, and whoever answers talks about this passage specifically:\n${pointed.text}\n` : ''}${myText != null ? `THE OWNER JUST SAID${myN ? ` (#${myN})` : ''}: ${myText}\n` : 'The owner is lurking; continue the chat.\n'}${nextN ? `${numbering(nextN)}\n` : ''}
${room.locked ? 'This is a closed room: nobody new joins and nobody leaves. Only the members listed above speak.' : 'A new member may join now and then: give them a MEMBER line right before their first message.'}
Never write a line for the owner: the owner speaks for themselves.
After the chat lines, write down what is worth remembering from THIS turn for later turns (never shown to anyone): at most 3 NOTE lines and at most 1 ROOM line, in English. Skip them when nothing new was committed to.
Write the chat in Korean. Output exactly in this format and nothing else:
@<handle>: <message>
SYS: <system line>
REACT: #<message number> | <1 to 8 emoji in a row, one per person reacting; the same emoji twice means two people>
FLAG: @<handle> | <what rule they broke, Korean, short>
NOTE: <@handle, or OWNER> | <under 15 words: a take they committed to, a prediction, a change of mind, or how they now feel about someone here>
ROOM: <under 15 words: an in-joke born here, something the room settled on, or an argument left hanging>
${poll ? 'VOTE: @<handle> | <option number>\n' : ''}${room.locked ? '' : `${MEMBER_FMT}\n(type keys: ${Object.keys(TYPES).filter((k) => !OLD_TYPES.includes(k)).join(', ')})`}`;
}

export function spyStart(profile) {
    return `TASK
Mini game: a spy sneaks into the owner's room. Create ONE spy whose real stance is the opposite of the owner's concept: for example a character from the work in disguise, the author, a rival shipper, or someone who dislikes the owner. They will try to blend in.
${profile}

Output exactly one line, nothing else:
SPY: <@handle> | <Twitter display name> | <what the spy really is, Korean, short> | <what the spy really is, English> | <type key used as their cover> | <the cover account's Twitter bio, Korean, written like a real bio>
${TYPE_KEYS}`;
}

const ASKER = `How askers write in an anonymous question box (this box is the exception to the voice rules above): short anonymous messages, mostly banmal or blunt 음슴체; some are plain ~요 but never service-tone honorifics (no 여쭤봐요, ~해주실 수 있나요, 늘 잘 보고 있어요ㅠㅠ). At most one message in the batch may call the owner <name>님. Rarely ! or ㅠ. Sometimes profanity. Many are one line.`;
export function pushAsk(n, name, intro, past, said = []) {
    return `TASK
The owner's anonymous question box page (a Korean service), titled with the owner's name "${name}".${intro ? ` The owner's line at the top: "${intro}".` : ''}
${n} new anonymous messages just arrived. A real box, not a polite interview: questions about their stuff and takes, requests, nosy personal questions, questions about the work and its characters and ships, a clever needling one that pokes at something they said before, and now and then a hostile one. Fit everything to the account and to what has happened.
${ASKER}
${past ? `EARLIER MESSAGES AND ANSWERS (askers remember and follow up):\n${past}\n` : ''}${said.length ? `THINGS THE OWNER HAS SAID OR CLAIMED IN THEIR GROUP CHAT (some askers were there; one or two messages may poke at one of these, anonymously, without saying where they saw it):\n${said.map((x) => `- ${x}`).join('\n')}\n` : ''}
Write in Korean. Output exactly in this format and nothing else:
Q: <message>
Q: <message>`;
}

export function pushAnswer(q, a, followers) {
    return `TASK
The owner answered an anonymous question, and the answer was automatically posted on Twitter as a tweet with the question card attached.
1. Replies under the tweet from other accounts. How many and how heated scales with the follower count (${followers}) and how interesting the answer is: from 3 for a small account up to 15 for a big one. Real fandom replies: their own takes on the answer, jokes, dry agreement, and a good share of clever, subtle digs.
2. Like and retweet counts, and the follower change.
3. The answer may make 0-2 NEW anonymous questions arrive in the box: follow-ups, someone nitpicking a detail of the answer, someone poking at it.

QUESTION: ${q}
ANSWER: ${a}

Write in Korean. Output exactly in this format and nothing else:
R: <reply account's display name> | <reply>
(…)
LIKES: <number>
RT: <number>
FOLLOW: <follower change, e.g. +12 or -40>
Q: <new anonymous question, only if any>`;
}

// the owner screenshots a member's message and posts it on their own timeline
export function captureTweet(who, text, comment, followers, room) {
    return `TASK
The owner took a screenshot of a message from their group chat ("${room || 'a room about the work'}") and posted it on their Twitter (X) timeline${comment ? ' with a comment' : ' with no comment'}.
1. Replies under the tweet from other accounts. How many and how heated scales with the follower count (${followers}) and how juicy the screenshot is: from 3 for a small account up to 15 for a big one. Real fandom replies: takes on what was said, jokes, dry digs at the owner. ${who ? 'The name in the screenshot is left showing: a couple of replies tell the owner to cover the name, and the person may well see this.' : 'The name is blacked out: nobody complains about that; one or two try to guess who it is.'}
2. Like and retweet counts, and the follower change.

SCREENSHOT: ${who || '(name blacked out)'}: ${text}
${comment ? `THE OWNER'S COMMENT: ${comment}\n` : ''}
Write in Korean. Output exactly in this format and nothing else:
R: <reply account's display name> | <reply>
(…)
LIKES: <number>
RT: <number>
FOLLOW: <follower change, e.g. +12 or -40>`;
}

export function visitStart(want) {
    return `TASK
Invent SOMEONE ELSE's Twitter (X) group chat about the same work, and the chat that is already going on. The room takes after its host: a strict one is tidy and tense, a lazy one is a free-for-all, one who plays favourites has an inner circle, an absent one leaves the regulars in charge. Its host has a type and a secret; 6-9 members with display names and @handles, mixed activity levels. Mostly ordinary fandom people with a clear fave and stance, only one or two edgy kinds. A new guest is about to quietly join; nobody knows anything about them.
${want ? `THE ROOM SHOULD BE LIKE: ${want}` : 'Pick an interesting room (a ship room, a character room, a canon talk room, a theory room, etc).'}
${TYPE_KEYS}
${SECRET_HINT}

Write in Korean. Output exactly in this format and nothing else:
HOST: <@handle> | <display name> | <type key> | <host's Twitter bio, Korean> | <host secret, English> | <how this host runs the room and what the room feels like because of it, English, one line>
TOPIC: <room topic>
RULES: <room rules, short>
${MEMBER_FMT}
(…)
@<handle>: <message>
(…)`;
}

export function visitChat({ v, log, myText, myN = 0, nextN = 0, me, events, count = '6-9' }) {
    return `TASK
Someone else's Twitter (X) group chat about the work. Continue it: ${count} messages. The members' deep talk about the work goes on; the guest is just one more account.
THE GUEST: "${me.name}" (@${me.id}), rank: ${rankLine(me.cnt)}. Nobody knows who the guest really is, and nobody assumes anything about them.
- Do not single the guest out and do not narrate their arrival. Most messages are not about the guest. Members reply to the guest only now and then and only if what they said is interesting; a newbie guest is mostly ignored or answered curtly.
- Nobody is especially nice to the guest. Nobody welcomes them warmly unless it is natural.
- A bait or troll take from the guest gets the reaction it would really get: often ignored or one dry reply, sometimes a few people bite if it is good bait. Nobody instantly figures out they are trolling.
- The host does not nag and never brings up the rules or the notice over small things. Only after clear, repeated or serious rule breaking does the host step in, in their own way: first a short warning, then a mute, and a kick only for the worst.
- Messages in the log are numbered (#12). Reactions are part of the chat: people tap an emoji on a message instead of replying. Use REACT lines freely: a message that lands collects several different emoji from several people (3-8 on a hit, 1-2 on an ordinary one); most messages get none. Any emoji that fits, never a fixed set: the odd, specific ones real people pick.
- Sometimes a message is a photo, meme or link, described in words inside brackets at the start: [사진: what it shows], [짤: what the meme is], [링크: what it links to], optionally followed by a comment. Others can react to what it shows.
- ${RANK_RULE}

${TALK}

HOST: "${v.host.name}" (@${v.host.id}; ${TYPES[v.host.type]?.[1] ?? v.host.type}; secret: ${v.host.secEn})${v.host.way ? `\nHOW THE HOST RUNS IT: ${v.host.way}` : ''}
TOPIC: ${v.topic}
RULES: ${v.rules}
MEMBERS:
${v.cast.map((c) => `- @${c.id} "${c.name}" | ${TYPES[c.type]?.[1] ?? c.type} | ${c.pubEn || c.pub} | secret: ${c.secEn || c.sec || 'none'} | rank: ${rankLine(c.cnt)}`).join('\n')}
${events.length ? `\nWHAT JUST HAPPENED:\n${events.map((e) => `- ${e}`).join('\n')}\n` : ''}
${log ? `CHAT SO FAR:\n${log}\n` : ''}${myText != null ? `THE GUEST @${me.id} JUST SAID${myN ? ` (#${myN})` : ''}: ${myText}\n` : 'The guest is lurking; continue the chat.\n'}${nextN ? `${numbering(nextN)}\n` : ''}
Never write a line for the guest: the guest speaks for themselves.
Write in Korean. Output exactly in this format and nothing else:
@<handle>: <message>
SYS: <system line>
REACT: #<message number> | <1 to 8 emoji in a row, one per person reacting; the same emoji twice means two people>
MUTE: guest | <turns>   (only if the host mutes the guest)
KICK: guest   (only if the host kicks the guest)`;
}
