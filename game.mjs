import { expandRoster } from './expansion.mjs';

const jutsu = {
  steal: { name: '变身术', mark: '变', type: '策略', cost: 1, description: '获得距离 1 的敌人的一件指定装备或一张随机手牌，加入手牌。', copies: 3 },
  dismantle: { name: '扰乱术', mark: '扰', type: '策略', cost: 1, description: '弃置任意距离敌人的一件指定装备或一张随机手牌。', copies: 4 },
  strike: { name: '基础体术', mark: '拳', type: '攻击', range: 1, damage: 1, description: '对一名射程内的敌人造成 1 点伤害。可被替身术抵消。', copies: 7 },
  blast: { cost: 3, name: '起爆符', mark: '爆', type: '攻击', range: 2, damage: 2, description: '对一名射程内的敌人造成 2 点伤害。可被替身术抵消。', copies: 3 },
  combo: { cost: 2, name: '分身连击', mark: '连', type: '攻击', range: 1, damage: 2, description: '对一名射程内的敌人造成 2 点伤害。可被替身术抵消。', copies: 4 },
  throwStar: { name: '手里剑投掷', mark: '投', type: '攻击', range: 2, damage: 1, description: '对一名射程内的敌人造成 1 点伤害。可被替身术抵消。', copies: 4 },
  breaker: { cost: 2, name: '破甲击', mark: '破', type: '攻击', range: 1, damage: 1, pierce: true, description: '对一名射程内的敌人造成 1 点伤害，无视护甲和防具。可被替身术抵消。', copies: 4 },
  feint: { cost: 3, name: '佯攻投掷', mark: '佯', type: '攻击', range: 2, damage: 1, bypassSubstitution: true, description: '对一名射程内的敌人造成 1 点伤害。替身术无法抵消，其他符合条件的防御照常生效。', copies: 2 },
  surprise: { cost: 2, name: '瞬身突袭', mark: '袭', type: '攻击', range: 1, damage: 1, bypassSubstitution: true, description: '对一名射程内的敌人造成 1 点伤害。替身术无法抵消，其他符合条件的防御照常生效。', copies: 3 },
  dodge: { name: '替身术', mark: '替', type: '反应', description: '受到可用替身术抵消的攻击时，可打出此牌闪避。', copies: 5 },
  blink: { name: '瞬身之术', mark: '瞬', type: '反应', description: '受到来自距离 2 或更远的攻击时，可打出此牌闪避，也能对付不可替身的攻击。', copies: 2 },
  heal: { name: '应急包扎', mark: '愈', type: '治疗', healing: 1, description: '让自己或一名盟友恢复 1 点生命。', copies: 6 },
  ration: { name: '兵粮丸', mark: '粮', type: '治疗', healing: 2, description: '让自己或一名盟友恢复最多 2 点生命。', copies: 3 },
  draw: { name: '查克拉提炼', mark: '炼', type: '补牌', draws: 2, description: '摸两张牌。', copies: 4 },
  clones: { name: '分身术', mark: '分', type: '补牌', draws: 3, discardAfterDraw: true, description: '摸三张牌，然后随机弃一张手牌。', copies: 3 },
  shuriken: { name: '风魔手里剑', mark: '扇', type: '忍具', slot: 'tool', rangeBonus: 1, description: '装备后，你的攻击距离 +1。', copies: 4 },
  vest: { name: '护身软甲', mark: '甲', type: '防具', slot: 'defense', description: '每次自己的回合开始时重整。下次受到未被闪避的攻击时，伤害减少 1 点。', copies: 3 },
  cloak: { name: '防风斗篷', mark: '袍', type: '防具', slot: 'defense', description: '受到来自距离 2 或以上的攻击时，伤害减少 1 点。', copies: 3 },
};

export const cards = jutsu;
export const chakraLimit = 5;

export function actingSeat(game) {
  return game.pending?.seat ?? game.turn;
}

const originalRoster = [
  { name: '漩涡鸣人', title: '木叶忍者', portrait: 'naruto', element: '风', tactics: '免费补牌，适合攒查克拉。摸到的牌随机，手牌过多仍要弃掉。', skillCost: 0, cooldown: 1, team: 0, hp: 4, ability: 'draw', skill: '影分身之术', detail: '摸一张牌。牌堆与弃牌堆都为空时无法发动。' },
  { name: '手鞠', title: '砂隐风遁忍者', portrait: 'temari', element: '风', tactics: '能远程削减敌方手牌。无法指定弃牌，也拆不掉已穿戴的装备。', skillCost: 0, cooldown: 1, team: 1, hp: 4, ability: 'discard', skill: '镰鼬之术', detail: '使手牌最多的敌人随机弃一张牌，无视距离。敌人均无手牌时无法发动。' },
  { name: '春野樱', title: '木叶医疗忍者', portrait: 'sakura', element: '水', tactics: '能为队友续命。治疗占用两点查克拉，濒死时还得靠治疗牌。', skillCost: 2, cooldown: 1, team: 0, hp: 4, ability: 'heal', skill: '掌仙术', detail: '为存活且受伤的友方中生命最低者恢复 1 点生命，可以治疗自己。' },
  { name: '我爱罗', title: '砂隐风影', portrait: 'gaara', element: '土', tactics: '能免费抵消小额伤害。护甲只保护自己，破甲击可以穿透。', skillCost: 0, cooldown: 1, team: 1, hp: 5, ability: 'armor', skill: '砂之铠甲', detail: '获得一层护甲，使下一次未被闪避的攻击伤害减少 1 点，随后移除护甲。护甲无法叠加。' },
  { name: '宇智波鼬', title: '晓组织成员', portrait: 'itachi', element: '火', tactics: '一次发动既能干扰又能补牌。敌方空手时无法借此摸牌。', skillCost: 1, cooldown: 1, team: 3, hp: 4, ability: 'discard-draw', skill: '月读', detail: '让手牌最多的敌人随机弃一张牌，然后你摸一张牌。' },
  { name: '宇智波佐助', title: '鹰小队队长', portrait: 'sasuke', element: '雷', tactics: '适合用高伤害牌集中爆发。若攻击被闪避，增伤无法留到下一回合。', skillCost: 1, cooldown: 1, team: 2, hp: 4, ability: 'attack-bonus', skill: '千鸟', detail: '本回合尚可攻击时发动，本回合下一次命中的攻击伤害 +1。' },
  { name: '宇智波斑', title: '宇智波一族', portrait: 'madara', element: '火', tactics: '能同时获得护甲和手牌。护甲未消耗时无法再次发动，水属性攻击可破甲。', skillCost: 2, cooldown: 1, team: 2, hp: 4, ability: 'armor-draw', skill: '须佐能乎', detail: '无护甲时，获得一层护甲并摸一张牌。' },
  { name: '宇智波带土', title: '晓组织成员', portrait: 'obito', element: '火', tactics: '能躲过一次不可替身的攻击。先用低伤攻击消耗神威，或等冷却时集火。', skillCost: 1, cooldown: 1, team: 3, hp: 4, ability: 'phase', skill: '神威', detail: '到自己下回合开始前，自动闪避一次攻击。水属性攻击可破除神威。' },
  { name: '旗木卡卡西', title: '木叶上忍', portrait: 'kakashi', element: '雷', tactics: '每回合都能找攻击牌。复制的牌仍受距离和查克拉限制。', skillCost: 0, cooldown: 0, team: 0, hp: 5, ability: 'search', searchType: '攻击', skill: '写轮眼·复制', detail: '从牌堆取一张最靠近顶部的攻击牌。牌堆没有攻击牌时无法发动。' },
  { name: '迈特凯', title: '木叶上忍', portrait: 'guy', element: '土', tactics: '可以连续进攻，逼出两次防御。追加攻击要扣生命，手牌上限也随之降低。', skillCost: 0, cooldown: 0, team: 0, hp: 6, ability: 'extra-attack', skill: '八门遁甲', detail: '本回合攻击一次后，可失去 1 点生命，再出一张攻击牌。生命至少为 2，且手中还有可打出的攻击牌。' },
  { name: '日向雏田', title: '日向一族', portrait: 'hinata', element: '水', tactics: '可以替队友挡伤。无法指定保护对象，穿透攻击能绕过护甲。', skillCost: 1, cooldown: 2, team: 0, hp: 4, ability: 'ally-armor', skill: '守护八卦', detail: '给生命最低且没有护甲的存活友方一层护甲，可以保护自己。' },
  { name: '奈良鹿丸', title: '木叶军师', portrait: 'shikamaru', element: '土', tactics: '能压制敌方进攻。束缚期间对手仍可用策略牌、技能和治疗牌。', skillCost: 1, cooldown: 2, team: 0, hp: 4, ability: 'bind', skill: '影子模仿术', detail: '束缚生命最高且未被束缚的敌人，使其下个回合无法出攻击牌。' },
  { name: '李洛克', title: '木叶体术忍者', portrait: 'lee', element: '风', tactics: '能同时补牌和扩大射程。射程只维持一回合，也不能增加攻击次数。', skillCost: 0, cooldown: 2, team: 0, hp: 4, ability: 'range-bonus', skill: '木叶旋风', detail: '摸一张牌，本回合攻击距离 +1。' },
  { name: '山中井野', title: '感知忍者', portrait: 'ino', element: '水', team: 0, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'bind', skill: '心转身之术', detail: '束缚生命最高且未被束缚的敌人，使其下回合不能出攻击牌。',
    tactics: '牵制高生命敌人，为队友争取治疗时间。' },
  { name: '秋道丁次', title: '秋道一族', portrait: 'choji', element: '土', team: 0, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'attack-bonus', skill: '倍化之术', detail: '本回合下一次命中的攻击伤害 +1。',
    tactics: '适合蓄力重击，先用策略牌消耗对方手牌。' },
  { name: '猿飞阿斯玛', title: '第十班导师', portrait: 'asuma', element: '风', team: 0, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'pierce', skill: '飞燕', detail: '摸一张牌，本回合下一次命中的攻击无视护甲和防具。',
    tactics: '适合对付护甲与防具叠加的前排，仍会被闪避。' },
  { name: '犬冢牙与赤丸', title: '追踪搭档', portrait: 'kiba', element: '风', team: 0, hp: 4, skillCost: 0, cooldown: 2,
    ability: 'double', skill: '牙通牙', detail: '本回合额外获得一次攻击机会，仍须支付出牌费用。',
    tactics: '先逼出反应牌再追击，需要预留两张攻击牌。' },
  { name: '油女志乃', title: '虫使', portrait: 'shino', element: '土', team: 0, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'drain', skill: '寄坏虫术', detail: '使查克拉最多的敌人失去最多 2 点查克拉，自己摸一张牌。',
    tactics: '压制高消耗忍术，免费攻击仍可打出。' },
  { name: '夕日红', title: '幻术上忍', portrait: 'kurenai', element: '火', team: 0, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'discard-draw', skill: '魔幻·树缚杀', detail: '使手牌最多的敌人随机弃一张牌，自己摸一张牌。',
    tactics: '借幻术削减手牌，对空手目标无效。' },
  { name: '日向宁次', title: '日向分家', portrait: 'neji', element: '雷', team: 0, hp: 4, skillCost: 0, cooldown: 2,
    ability: 'drain', skill: '八卦六十四掌', detail: '使查克拉最多的敌人失去最多 2 点查克拉，自己摸一张牌。',
    tactics: '封锁查克拉，配合水印穿透防具。' },
  { name: '天天', title: '忍具专家', portrait: 'tenten', element: '风', team: 0, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'equipment', skill: '双升龙', detail: '从牌堆顶向下取第一件忍具或防具。',
    tactics: '优先补足装备，牌堆缺少装备时无法发动。' },
  { name: '自来也', title: '妙木山仙人', portrait: 'jiraiya', element: '火', team: 0, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'ambush', skill: '仙法·五右卫门', detail: '本回合攻击距离 +1，下一次命中的攻击伤害 +1。',
    tactics: '与风属性队友配合能远攻，需提前保留攻击牌。' },
  { name: '大蛇丸', title: '音隐首领', portrait: 'orochimaru', element: '土', team: 9, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'shed', skill: '不尸转生', detail: '解除自身束缚并恢复 1 点生命。',
    tactics: '可自行解控，生命已满时仍可借此解除束缚。' },
  { name: '纲手', title: '五代火影', portrait: 'tsunade', element: '土', team: 0, hp: 4, skillCost: 2, cooldown: 3,
    ability: 'heal-two', skill: '百豪之术', detail: '使生命最低的受伤友方恢复最多 2 点生命。',
    tactics: '能挽回重伤队友，注意预留查克拉。' },
  { name: '大和', title: '木遁上忍', portrait: 'yamato', element: '土', team: 0, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'ally-armor', skill: '木遁·木锭壁', detail: '为生命最低且没有护甲的友方提供一层护甲。',
    tactics: '保护生命偏低的友方，警惕穿透攻击。' },
  { name: '志村团藏', title: '根部首领', portrait: 'danzo', element: '风', team: 0, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'phase', skill: '伊邪那岐', detail: '下回合前自动闪避一次攻击。火属性攻击可破除此术。',
    tactics: '能化解一次重击，火属性可破除此术。' },
  { name: '佐井', title: '墨绘忍者', portrait: 'sai', element: '水', team: 0, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'search', searchType: '策略', skill: '超兽伪画', detail: '从牌堆顶向下取第一张策略牌。',
    tactics: '补充策略牌，适合破坏敌方装备。' },
  { name: '山中风', title: '根部感知忍者', portrait: 'fu', element: '风', team: 0, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'disrupt', skill: '心转傀儡咒印', detail: '清除敌方全部连携印，自己摸一张牌。',
    tactics: '在敌人即将触发连携时打断配合。' },
  { name: '油女取根', title: '根部虫使', portrait: 'torune', element: '土', team: 0, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'discard', skill: '磷坏虫', detail: '使手牌最多的敌人随机弃一张牌。',
    tactics: '牵制囤牌的敌人，无法指定弃牌。' },
  { name: '勘九郎', title: '傀儡师', portrait: 'kankuro', element: '土', team: 1, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'search', searchType: '策略', skill: '傀儡术·乌鸦', detail: '从牌堆顶向下取第一张策略牌。',
    tactics: '借策略牌牵制敌人，盗取仍受距离限制。' },
  { name: '马基', title: '砂隐上忍', portrait: 'baki', element: '风', team: 1, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'pierce', skill: '风之刃', detail: '摸一张牌，本回合下一次命中的攻击无视护甲和防具。',
    tactics: '可绕过防御，遇到闪避仍会落空。' },
  { name: '千代', title: '傀儡顾问', portrait: 'chiyo', element: '水', team: 1, hp: 4, skillCost: 1, cooldown: 3,
    ability: 'search', searchType: '治疗', skill: '己生转生', detail: '从牌堆顶向下取第一张治疗牌。',
    tactics: '提前储备救援牌，牌堆里没有治疗牌时无法发动。' },
  { name: '照美冥', title: '五代水影', portrait: 'mei', element: '火', team: 4, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'melt', skill: '溶遁·溶怪之术', detail: '选择有护甲或防具的最低生命敌人，优先移除护甲，否则弃置防具。',
    tactics: '优先拆掉防护，敌人没有防护时无法发动。' },
  { name: '长十郎', title: '水影护卫', portrait: 'chojuro', element: '水', team: 4, hp: 5, skillCost: 1, cooldown: 2,
    ability: 'attack-bonus', skill: '平目鲽·解放', detail: '本回合下一次命中的攻击伤害 +1。',
    tactics: '近身爆发强，需防范对手的替身术。' },
  { name: '青', title: '白眼侦察忍者', portrait: 'ao', element: '水', team: 4, hp: 4, skillCost: 0, cooldown: 2,
    ability: 'reveal', skill: '白眼·洞察', detail: '解除敌方自动闪避状态，自己摸一张牌。',
    tactics: '克制自动闪避，无法阻止手牌闪避。' },
  { name: '桃地再不斩', title: '鬼人', portrait: 'zabuza', element: '水', team: 4, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'ambush', skill: '雾隐之术', detail: '本回合攻击距离 +1，下一次命中的攻击伤害 +1。',
    tactics: '适合越过近敌进攻，束缚期间不能发动。' },
  { name: '白', title: '冰遁少年', portrait: 'haku', element: '风', team: 4, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'bind', skill: '冰遁·魔镜冰晶', detail: '束缚生命最高且未被束缚的敌人，使其下回合不能出攻击牌。',
    tactics: '与再不斩配合控制战场，敌人仍可使用策略牌。' },
  { name: '大野木', title: '三代土影', portrait: 'onoki', element: '土', team: 6, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'pierce', skill: '尘遁·原界剥离之术', detail: '摸一张牌，本回合下一次命中的攻击无视护甲和防具。',
    tactics: '能突破多层护甲，仍需防范反应牌。' },
  { name: '艾', title: '四代雷影', portrait: 'ay', element: '雷', team: 5, hp: 5, skillCost: 1, cooldown: 2,
    ability: 'armor-draw', skill: '雷遁查克拉模式', detail: '无护甲时获得一层护甲并摸一张牌。',
    tactics: '借护甲和补牌持续进攻，护甲无法叠加。' },
  { name: '奇拉比', title: '八尾人柱力', portrait: 'bee', element: '风', team: 5, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'double', skill: '尾兽化·八卷', detail: '本回合额外获得一次攻击机会，仍须支付出牌费用。',
    tactics: '适合连续攻击，需留足手牌和查克拉。' },
  { name: '君麻吕', title: '辉夜一族', portrait: 'kimimaro', element: '风', team: 9, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'armor-draw', skill: '尸骨脉·唐松之舞', detail: '无护甲时获得一层护甲并摸一张牌。',
    tactics: '护甲能挡住普通攻击，遇到穿透攻击仍会受伤。' },
  { name: '绝', title: '黑白双生', portrait: 'zetsu', element: '土', team: 3, hp: 4, skillCost: 0, cooldown: 2,
    ability: 'parasitize', standee: true, skill: '蜉蝣之术', detail: '清除敌人的连携印，每清除一个恢复 1 点查克拉，自己摸一张牌。',
    tactics: '捕捉敌方连携印，为己方回复查克拉。' },
  { name: '干柿鬼鲛', title: '雾隐叛忍', portrait: 'kisame', element: '水', team: 3, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'absorb', standee: true, skill: '水遁·大鲛弹之术', detail: '从查克拉最多的敌人处吸收最多 2 点查克拉。',
    tactics: '克制依赖查克拉的对手，自己满能量时收益降低。' },
  { name: '赤砂之蝎', title: '傀儡师', portrait: 'sasori', element: '风', team: 3, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'search', searchType: '策略', standee: true, skill: '赤秘技·百机操演', detail: '从牌堆顶向下取第一张策略牌。',
    tactics: '寻找策略牌干扰敌人，风印可配合火属性队友。' },
  { name: '迪达拉', title: '爆破部队出身', portrait: 'deidara', element: '火', team: 6, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'ambush', standee: true, skill: '起爆黏土', detail: '本回合攻击距离 +1，下一次命中的攻击伤害 +1。',
    tactics: '擅长远程爆发，面对闪避时要把握时机。' },
  { name: '山椒鱼半藏', title: '雨隐首领', portrait: 'hanzo', element: '水', team: 7, hp: 4, skillCost: 1, cooldown: 2,
    ability: 'bind', standee: true, skill: '毒雾之术', detail: '束缚生命最高且未被束缚的敌人，使其下回合不能出攻击牌。',
    tactics: '牵制主攻手，无法阻止治疗或装备。' },
  { name: '长门', title: '轮回眼', portrait: 'nagato', element: '风', team: 7, hp: 4, skillCost: 1, cooldown: 1,
    ability: 'repel', standee: true, skill: '神罗天征', detail: '让生命最低且有装备的敌人收回一件装备，优先防具。自己摸一张牌。',
    tactics: '能逼退敌方装备，回手后对手可以重新装备。' },
  { name: '大筒木辉夜', title: '卯之女神', portrait: 'kaguya', element: '水', team: 8, hp: 5, skillCost: 1, cooldown: 2,
    ability: 'dimension', standee: true, skill: '天之御中', detail: '本回合攻击距离 +1，攻击无视神威、伊邪那岐、护甲和防具。',
    tactics: '适合破解神威与护甲，仍可被反应牌闪避。' },
  { name: '大筒木羽衣', title: '六道仙人', portrait: 'hagoromo', element: '雷', team: 8, hp: 4, skillCost: 0, cooldown: 1,
    ability: 'relay', standee: true, skill: '忍宗·查克拉传承', detail: '自己摸一张牌，存活队友恢复 1 点查克拉。',
    tactics: '支援队友蓄力，水雷连携能穿透防御。' },
];

export const roster = [...originalRoster, ...expandRoster(originalRoster)];

export const counters = { 火: '风', 风: '雷', 雷: '土', 土: '水', 水: '火' };

const linkLabels = {
  range: '射程 +1', pierce: '穿透护甲和防具', armor: '获得护甲',
  draw: '摸一张牌', charge: '恢复 1 点查克拉',
};

export function linkEffect(fighter) {
  return linkLabels[linkType(fighter)];
}

function linkType(fighter) {
  const seal = fighter.seal;
  if (!seal) return null;
  const pair = seal + fighter.element;
  if (pair === '风火' || pair === '火风') return 'range';
  if (pair === '水雷' || pair === '雷水') return 'pierce';
  if (pair === '水土' || pair === '土水') return 'armor';
  if (seal === fighter.element) return 'draw';
  return 'charge';
}

export function countersTarget(actor, target) {
  return counters[actor.element] === target.element;
}

export const teams = ['木叶村', '砂隐村', '宇智波', '晓组织', '雾隐村', '云隐村', '岩隐村', '雨隐村', '大筒木', '音隐村', '其他'];
export function seatOrder(fighters) {
  if (fighters.length === 4 && fighters[0].team === fighters[2].team) return [0, 2, 1, 3];
  return fighters.map((_, i) => i);
}

export function nextAlly(fighters, seat) {
  for (let step = 1; step < fighters.length; step++) {
    const other = fighters[(seat + step) % fighters.length];
    if (other.life > 0 && other.team === fighters[seat].team) return other;
  }
}

export function distanceBetween(fighters, from, to) {
  const livingSeats = seatOrder(fighters).filter((index) => fighters[index]?.life > 0);
  const a = livingSeats.indexOf(from);
  const b = livingSeats.indexOf(to);
  if (a < 0 || b < 0) return null;
  const gap = Math.abs(a - b);
  return Math.min(gap, livingSeats.length - gap);
}

export const squads = ['青队', '赤队', '金队', '紫队', '蓝队', '绿队', '橙队', '银队'];

export function validFormat(size, teamCount) {
  return Number.isInteger(size) && size >= 2 && size <= squads.length &&
    Number.isInteger(teamCount) && teamCount >= 2 && teamCount <= size;
}

export function createGame(character = 0, random = Math.random, partner = null) {
  return createRoomBattle([character, null, partner, null], undefined, random);
}

export function createRoomBattle(characters, teamCount = 2, random = Math.random) {
  const chosen = characters.filter(index => index != null);
  const reserved = new Set(chosen);
  if (!validFormat(characters.length, teamCount) || reserved.size !== chosen.length ||
      chosen.some(index => !Number.isInteger(index) || !roster[index])) {
    throw new Error('人数或队伍设置无效，且角色不能重复。');
  }
  const pool = roster.filter((_, index) => !reserved.has(index));
  shuffle(pool, random);
  return createBattle(characters.map(index => roster[index] ?? pool.pop()), random, teamCount);
}

function createBattle(lineup, random, teamCount) {
  const deck = Object.entries(cards).flatMap(([id, card]) => Array(card.copies).fill(id));
  const game = {
    fighters: lineup.map((fighter, seat) => ({
      ...fighter, origin: fighter.team, team: seat % teamCount, life: fighter.hp, chakra: 1, readyRound: 1, seal: null, hand: [], armor: 0, phased: false, bound: false,
      equipment: { tool: null, defense: null }, vestReady: false,
    })),
    player: 0, random, deck, discard: [], log: [`${lineup.length} 名忍者分为 ${teamCount} 队，最后留在场上的队伍获胜。`],
    pending: null, turn: 0, round: 0, attacks: 0, maxAttacks: 1, rangeBonus: 0, attackBonus: 0, skillUsed: false, winner: null, lastAttack: null,
  };
  shuffle(deck, random);
  game.fighters.forEach((fighter) => draw(game, fighter, 4));
  startTurn(game);
  return game;
}

function shuffle(pile, random) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
}

function draw(game, fighter, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (!game.deck.length) {
      game.deck = game.discard.splice(0);
      shuffle(game.deck, game.random);
    }
    if (!game.deck.length) break;
    fighter.hand.push(game.deck.pop());
    drawn++;
  }
  return drawn;
}

function spend(game, fighter, index) {
  game.discard.push(fighter.hand.splice(index, 1)[0]);
}

function startTurn(game) {
  if (game.turn === game.player) game.round++;
  game.attacks = 0;
  game.maxAttacks = 1;
  game.rangeBonus = 0;
  game.attackBonus = 0;
  game.skillUsed = false;
  const fighter = game.fighters[game.turn];
  fighter.chakra = Math.min(chakraLimit, fighter.chakra + 2);
  game.dimension = false;
  game.pierceNext = false;
  fighter.phased = false;
  fighter.vestReady = fighter.equipment.defense === 'vest';
  if (game.round >= 16) {
    const damage = 1 + Math.floor((game.round - 16) / 3);
    game.log.push(`战场消耗使${fighter.name}失去 ${damage} 点生命。`);
    if (damage >= fighter.life) {
      beginRescue(game, game.turn, damage, true);
      return;
    }
    fighter.life -= damage;
  }
  drawForTurn(game);
}

function drawForTurn(game) {
  const fighter = game.fighters[game.turn];
  const drawn = draw(game, fighter, game.round === 1 && game.turn === 0 ? 1 : 2);
  game.log.push(`${fighter.name}开始回合，摸了 ${drawn} 张牌。`);
}

function eliminate(game, fighter) {
  fighter.seal = null;
  game.discard.push(...fighter.hand.splice(0));
  for (const slot of ['tool', 'defense']) {
    if (fighter.equipment[slot]) game.discard.push(fighter.equipment[slot]);
    fighter.equipment[slot] = null;
  }
  game.log.push(`${fighter.name}退场。`);
  const remaining = new Set(game.fighters.filter(f => f.life > 0).map(f => f.team));
  if (game.pending?.kind === 'rescue') {
    const dying = game.fighters[game.pending.target];
    // The last opponent may concede while the other side is still responding.
    if (!remaining.size) dying.life = 1;
    remaining.add(dying.team);
  }
  if (!remaining.has(fighter.team)) game.log.push(`${squads[fighter.team]}全员退场。`);
  if (remaining.size === 1) {
    game.pending = null;
    game.winner = [...remaining][0];
    game.log.push(`${squads[game.winner]}取得胜利！`);
  }
}

export function surrender(game, seat) {
  const fighter = game.fighters[seat];
  const pending = game.pending;
  if (game.winner !== null || !fighter || (!fighter.life && pending?.target !== seat)) return false;
  if (pending?.target === seat) game.pending = null;
  fighter.life = 0;
  fighter.autoplay = false;
  fighter.surrendered = true;
  game.log.push(`${fighter.name}选择认输。`);
  eliminate(game, fighter);
  if (game.winner !== null) return true;
  if (game.pending?.seat === seat) nextRescuer(game);
  if (game.winner === null && !game.pending && !game.fighters[game.turn].life) advance(game);
  return true;
}

export function removableZones(fighter) {
  const zones = [];
  if (fighter.equipment.defense) zones.push('defense');
  if (fighter.equipment.tool) zones.push('tool');
  if (fighter.handCount ?? fighter.hand.length) zones.push('hand');
  return zones;
}

export function targets(game, cardId) {
  const actor = game.fighters[game.turn];
  const card = cards[cardId];
  if (!card || game.pending || game.winner !== null || actor.chakra < (card.cost ?? 0)) return [];
  const { type, range } = card;
  if (type === '反应' || (type === '攻击' && (actor.controlled || actor.bound || game.attacks >= game.maxAttacks))) return [];
  if (type === '补牌' || card.slot) return [game.turn];
  return game.fighters.flatMap((fighter, i) => {
    if (!fighter.life) return [];
    if (type === '策略') {
      if (fighter.team === actor.team || !removableZones(fighter).length) return [];
      if (cardId === 'steal' && distanceBetween(game.fighters, game.turn, i) !== 1) return [];
      return [i];
    }
    if (type === '攻击' && fighter.team !== actor.team) {
      const distance = distanceBetween(game.fighters, game.turn, i);
      if (distance !== null && distance <= range + attackRangeBonus(game)) return [i];
    }
    if (type === '治疗' && fighter.team === actor.team && fighter.life < fighter.hp) return [i];
    return [];
  });
}

export function attackRangeBonus(game) {
  const tool = game.fighters[game.turn].equipment.tool;
  const linkedRange = linkType(game.fighters[game.turn]) === 'range' ? 1 : 0;
  return game.rangeBonus + linkedRange + (cards[tool]?.rangeBonus ?? 0);
}

function activateLink(game, actor) {
  const effect = linkType(actor);
  if (!effect) return false;
  game.log.push(`${actor.name}触发${actor.seal}${actor.element}连携，${linkLabels[effect]}。`);
  actor.seal = null;
  if (effect === 'armor') actor.armor = 1;
  if (effect === 'draw') draw(game, actor, 1);
  if (effect === 'charge') actor.chakra = Math.min(chakraLimit, actor.chakra + 1);
  return effect === 'pierce';
}

export function play(game, index, targetIndex, zone) {
  const actor = game.fighters[game.turn];
  const id = actor.hand[index];
  if (!targets(game, id).includes(targetIndex)) return false;
  const target = game.fighters[targetIndex];
  const card = cards[id];
  if (card.type === '策略' && !removableZones(target).includes(zone)) return false;
  actor.chakra -= card.cost ?? 0;
  const { slot } = card;
  if (slot) {
    actor.hand.splice(index, 1);
    if (actor.equipment[slot]) game.discard.push(actor.equipment[slot]);
    actor.equipment[slot] = id;
    if (slot === 'defense') actor.vestReady = id === 'vest';
    game.log.push(`${actor.name}装备了「${card.name}」。`);
    return true;
  }
  spend(game, actor, index);
  if (card.type === '策略') {
    let removed;
    if (zone === 'hand') {
      const position = Math.floor(game.random() * target.hand.length);
      removed = target.hand.splice(position, 1)[0];
    } else {
      removed = target.equipment[zone];
      target.equipment[zone] = null;
      if (zone === 'defense') target.vestReady = false;
    }
    const stealing = id === 'steal';
    const destination = stealing ? actor.hand : game.discard;
    destination.push(removed);
    const item = zone === 'hand' ? '一张随机手牌' : `「${cards[removed].name}」`;
    game.log.push(`${actor.name}施放「${card.name}」，${stealing ? '获得' : '弃置'}了${target.name}的${item}。`);
    return true;
  }
  game.log.push(`${actor.name}对${targetIndex === game.turn ? '自己' : target.name}施放「${card.name}」。`);
  if (card.draws) {
    const drawn = draw(game, actor, card.draws);
    game.log.push(`${actor.name}摸了 ${drawn} 张牌。`);
    if (card.discardAfterDraw && actor.hand.length) {
      spend(game, actor, Math.floor(game.random() * actor.hand.length));
      game.log.push(`${actor.name}随机弃置了 1 张手牌。`);
    }
  }
  if (card.healing) target.life = Math.min(target.hp, target.life + card.healing);
  if (card.type === '攻击') launchAttack(game, targetIndex, id);
  return true;
}

function launchAttack(game, targetIndex, id) {
  const actor = game.fighters[game.turn];
  const target = game.fighters[targetIndex];
  game.attacks++;
  const pierce = activateLink(game, actor);
  const attack = { element: actor.element, from: game.turn, to: targetIndex, card: id, result: 'dodge', damage: 0, pierce };
  if (countersTarget(actor, target)) {
    const effect = target.phased ? '破除' + target.skill : target.armor ? '破除护甲' : '命中可削减 1 点查克拉';
    game.log.push(`${actor.element}克${target.element}，${effect}。`);
    if (target.phased) target.phased = false;
    else if (target.armor) target.armor = 0;
    else attack.drain = true;
  }
  if (target.phased && !game.dimension) {
    target.phased = false;
    game.lastAttack = attack;
    game.log.push(`${target.name}以「${target.skill}」闪避了攻击。`);
  } else {
    game.pending = { kind: 'defend', seat: targetIndex, target: targetIndex, attack };
    if (id === 'nightGuy' || !responseOptions(game).length) resolveHit(game, attack);
  }
}

export function responseOptions(game) {
  const pending = game.pending;
  if (!pending) return [];
  const hand = game.fighters[pending.seat].hand;
  if (pending.kind === 'rescue') {
    return hand.flatMap((id, index) => cards[id].healing ? [index] : []);
  }
  const { from, to, card } = pending.attack;
  const ranged = distanceBetween(game.fighters, from, to) >= 2;
  return hand.flatMap((id, index) => {
    const allowed = id === 'blink' ? ranged : id === 'dodge' && !cards[card].bypassSubstitution;
    return allowed ? [index] : [];
  });
}

function resolveHit(game, attack) {
  game.pending = null;
  const target = game.fighters[attack.to];
  const card = attack.card === 'nightGuy' ? { damage: 3, pierce: true } : cards[attack.card];
  const ranged = distanceBetween(game.fighters, attack.from, attack.to) >= 2;
  let damage = card.damage + game.attackBonus;
  if (!card.pierce && !attack.pierce && !game.dimension && !game.pierceNext) {
    damage = Math.max(0, damage - target.armor);
    target.armor = 0;
    if (damage > 0 && (target.vestReady || (target.equipment.defense === 'cloak' && ranged))) {
      damage--;
      target.vestReady = false;
      game.log.push(`${target.name}的「${cards[target.equipment.defense].name}」抵消了 1 点伤害。`);
    }
  }
  game.attackBonus = 0;
  game.pierceNext = false;
  if (damage > 0 && attack.drain && target.chakra > 0) {
    target.chakra--;
    game.log.push(`${target.name}因属性克制失去 1 点查克拉。`);
  }
  game.lastAttack = { ...attack, result: damage ? 'hit' : 'block', damage };
  game.log.push(damage ? `${target.name}受到 ${damage} 点伤害。` : `${target.name}的护甲挡住了伤害。`);
  if (damage >= target.life) beginRescue(game, attack.to, damage, false);
  else target.life -= damage;
}

function beginRescue(game, target, damage, beforeDraw) {
  const fighter = game.fighters[target];
  const needed = damage - fighter.life + 1;
  fighter.life = 0;
  game.log.push(`${fighter.name}濒死，需要恢复 ${needed} 点生命。`);
  game.pending = { kind: 'rescue', seat: target, target, needed, beforeDraw };
  if (!responseOptions(game).length) nextRescuer(game);
}

function nextRescuer(game) {
  const pending = game.pending;
  const fighter = game.fighters[pending.target];
  const count = game.fighters.length;
  for (let i = (pending.seat + 1) % count; i !== pending.target; i = (i + 1) % count) {
    const other = game.fighters[i];
    if (other.team !== fighter.team || !other.life) continue;
    pending.seat = i;
    if (responseOptions(game).length) return;
  }
  game.pending = null;
  eliminate(game, fighter);
  if (pending.beforeDraw && game.winner === null) advance(game);
}

export function respond(game, index) {
  const accepted = resolveResponse(game, index);
  // A player may have conceded while awaiting a defense or a rescue.
  if (accepted && !game.pending && game.winner === null && !game.fighters[game.turn].life) advance(game);
  return accepted;
}

function resolveResponse(game, index) {
  const pending = game.pending;
  if (!pending || game.winner !== null) return false;
  if (index === null) {
    if (pending.kind === 'defend') resolveHit(game, pending.attack);
    else nextRescuer(game);
    return true;
  }
  if (!responseOptions(game).includes(index)) return false;
  const actor = game.fighters[pending.seat];
  const card = cards[actor.hand[index]];
  spend(game, actor, index);
  if (pending.kind === 'defend') {
    game.lastAttack = pending.attack;
    game.pending = null;
    game.log.push(`${actor.name}以「${card.name}」闪避了攻击。`);
    return true;
  }
  const target = game.fighters[pending.target];
  pending.needed -= card.healing;
  game.log.push(`${actor.name}打出「${card.name}」救援${target.name}。`);
  if (pending.needed <= 0) {
    target.life = Math.min(target.hp, 1 - pending.needed);
    game.pending = null;
    game.log.push(`${target.name}脱离濒死，当前生命 ${target.life}。`);
    if (pending.beforeDraw) drawForTurn(game);
  } else if (!responseOptions(game).length) {
    nextRescuer(game);
  }
  return true;
}

function searchIndex(game, actor) {
  return game.deck.findLastIndex(id => actor.ability === 'equipment'
    ? Boolean(cards[id].slot) : cards[id].type === actor.searchType);
}

export function skillTarget(game) {
  const actor = game.fighters[game.turn];
  if (actor.controlled || actor.spent || game.pending || game.round < actor.readyRound || actor.chakra < actor.skillCost || game.skillUsed || game.winner !== null) return undefined;
  const living = game.fighters.filter((fighter) => fighter.life);
  switch (actor.ability) {
    case 'nightGuy':
      if (actor.life < 2 || actor.bound || game.attacks >= game.maxAttacks) return undefined;
      return living.filter(f => f.team !== actor.team).sort((a, b) => a.life - b.life)[0];
    case 'koto': return living.filter(f => f.team !== actor.team && !f.controlled)
      .sort((a, b) => b.chakra - a.chakra)[0];
    case 'draw': return game.deck.length || game.discard.length ? actor : undefined;
    case 'discard':
    case 'discard-draw': return living.filter((fighter) => fighter.team !== actor.team && fighter.hand.length)
      .sort((a, b) => b.hand.length - a.hand.length)[0];
    case 'heal-two':
    case 'heal': return living.filter((fighter) => fighter.team === actor.team && fighter.life < fighter.hp)
      .sort((a, b) => a.life - b.life)[0];
    case 'ritual': return actor.life > 1 && actor.hand.some(id =>
      cards[id].range && targets(game, id).length) ? actor : undefined;
    case 'cleanse':
    case 'teleport': return actor;
    case 'paper':
    case 'armor':
    case 'armor-draw': return actor.armor ? undefined : actor;
    case 'phase': return actor;
    case 'shed': return actor.bound || actor.life < actor.hp ? actor : undefined;
    case 'double': return actor.bound ? undefined : actor;
    case 'dimension':
    case 'ambush':
    case 'pierce':
    case 'attack-bonus': return !actor.bound && game.attacks < game.maxAttacks ? actor : undefined;
    case 'relay':
    case 'reveal':
    case 'parasitize':
    case 'disrupt': return actor;
    case 'drain':
    case 'absorb': return living.filter(f => f.team !== actor.team && f.chakra > 0)
      .sort((a, b) => b.chakra - a.chakra)[0];
    case 'repel':
    case 'melt': return living.filter(f => f.team !== actor.team &&
      (f.equipment.defense || (actor.ability === 'repel' ? f.equipment.tool : f.armor)))
      .sort((a, b) => a.life - b.life)[0];
    case 'equipment':
    case 'search': return searchIndex(game, actor) >= 0 ? actor : undefined;
    case 'extra-attack': {
      if (game.attacks !== 1 || actor.life <= 1 || actor.bound) return undefined;
      const canAttackAgain = actor.hand.some(id => {
        const card = cards[id];
        return card.type === '攻击' && actor.chakra >= (card.cost ?? 0) &&
          game.fighters.some((enemy, i) => enemy.life && enemy.team !== actor.team &&
            distanceBetween(game.fighters, game.turn, i) <= card.range + attackRangeBonus(game));
      });
      return canAttackAgain ? actor : undefined;
    }
    case 'forest':
    case 'ally-armor': return living.filter((fighter) => fighter.team === actor.team && !fighter.armor)
      .sort((a, b) => a.life - b.life)[0];
    case 'chains':
    case 'bind': return living.filter((fighter) => fighter.team !== actor.team && !fighter.bound)
      .sort((a, b) => b.life - a.life)[0];
    case 'range-bonus': return actor;
  }
}

export function useSkill(game) {
  const target = skillTarget(game);
  if (!target) return false;
  const actor = game.fighters[game.turn];
  actor.chakra -= actor.skillCost;
  actor.readyRound = game.round + actor.cooldown + 1;
  game.skillUsed = true;
  game.log.push(`${actor.name}发动「${actor.skill}」。`);
  const ally = nextAlly(game.fighters, game.turn);
  const recipient = actor.ability === 'relay' && ally ? ally : target;
  game.lastSkill = {
    sequence: (game.lastSkill?.sequence ?? 0) + 1,
    from: game.turn, to: game.fighters.indexOf(recipient),
    element: actor.element, skill: actor.skill, ability: actor.ability, result: 'skill',
  };
  if (ally) {
    ally.seal = actor.element;
    game.log.push(`${ally.name}获得${actor.element}印，下次攻击可连携：${linkEffect(ally)}。`);
  }
  switch (actor.ability) {
    case 'nightGuy':
      actor.spent = true;
      actor.life = 1;
      game.log.push(`死门开启，${actor.name}生命降至 1，向${target.name}发动夜凯。`);
      launchAttack(game, game.fighters.indexOf(target), 'nightGuy');
      break;
    case 'koto':
      target.controlled = true;
      game.log.push(`${target.name}中了别天神，下回合不能攻击或发动技能。`);
      break;
    case 'ritual':
      actor.life--;
      game.pierceNext = true;
      game.attackBonus = 1;
      break;
    case 'forest':
      target.armor = 1;
      target.bound = false;
      break;
    case 'paper':
      actor.armor = 1;
      game.rangeBonus++;
      break;
    case 'cleanse':
      for (const f of game.fighters) if (f.life && f.team === actor.team) f.bound = false;
      draw(game, actor, 1);
      break;
    case 'teleport':
      actor.bound = false;
      game.rangeBonus++;
      draw(game, actor, 1);
      break;
    case 'draw': draw(game, actor, 1); break;
    case 'discard':
    case 'discard-draw':
      spend(game, target, Math.floor(game.random() * target.hand.length));
      game.log.push(`${target.name}失去一张手牌。`);
      if (actor.ability === 'discard-draw') draw(game, actor, 1);
      break;
    case 'heal-two': target.life = Math.min(target.hp, target.life + 2); break;
    case 'heal': target.life++; break;
    case 'shed':
      actor.bound = false;
      actor.life = Math.min(actor.hp, actor.life + 1);
      break;
    case 'relay':
      if (ally) ally.chakra = Math.min(chakraLimit, ally.chakra + 1);
      draw(game, actor, 1);
      break;
    case 'reveal':
      for (const enemy of game.fighters) {
        if (enemy.team !== actor.team && enemy.phased) {
          enemy.phased = false;
          game.log.push(`${enemy.name}的「${enemy.skill}」被解除。`);
        }
      }
      draw(game, actor, 1);
      break;
    case 'parasitize':
    case 'disrupt':
      for (const enemy of game.fighters) {
        if (enemy.team !== actor.team && enemy.seal) {
          enemy.seal = null;
          game.log.push(`${enemy.name}的连携印被解除。`);
          if (actor.ability === 'parasitize') actor.chakra = Math.min(chakraLimit, actor.chakra + 1);
        }
      }
      draw(game, actor, 1);
      break;
    case 'absorb':
    case 'drain': {
      const amount = Math.min(2, target.chakra);
      target.chakra -= amount;
      if (actor.ability === 'absorb') actor.chakra = Math.min(chakraLimit, actor.chakra + amount);
      else draw(game, actor, 1);
      game.log.push(`${target.name}失去 ${amount} 点查克拉。`);
      break;
    }
    case 'repel':
    case 'melt': {
      const repel = actor.ability === 'repel';
      if (!repel && target.armor) {
        target.armor = 0;
        game.log.push(`${target.name}的护甲被熔解。`);
        break;
      }
      const slot = target.equipment.defense ? 'defense' : 'tool';
      const id = target.equipment[slot];
      target.equipment[slot] = null;
      if (slot === 'defense') target.vestReady = false;
      if (repel) {
        target.hand.push(id);
        draw(game, actor, 1);
      } else game.discard.push(id);
      game.log.push(`${target.name}${repel ? '收回' : '失去'}「${cards[id].name}」。`);
      break;
    }
    case 'double': game.maxAttacks++; break;
    case 'dimension':
      game.dimension = true;
      game.rangeBonus++;
      break;
    case 'pierce':
      game.pierceNext = true;
      draw(game, actor, 1);
      break;
    case 'ambush':
      game.rangeBonus++;
      game.attackBonus = 1;
      break;
    case 'armor':
    case 'ally-armor':
    case 'armor-draw':
      target.armor = 1;
      game.log.push(`${target.name}获得护甲。`);
      if (actor.ability === 'armor-draw') draw(game, actor, 1);
      break;
    case 'phase': actor.phased = true; break;
    case 'attack-bonus': game.attackBonus = 1; break;
    case 'equipment':
    case 'search': {
      const index = searchIndex(game, actor);
      actor.hand.push(game.deck.splice(index, 1)[0]);
      break;
    }
    case 'extra-attack':
      actor.life--;
      game.maxAttacks++;
      break;
    case 'chains':
    case 'bind':
      if (actor.ability === 'chains') target.chakra = Math.max(0, target.chakra - 1);
      target.bound = true;
      game.log.push(`${target.name}被束缚，下回合无法出攻击牌。`);
      break;
    case 'range-bonus':
      game.rangeBonus++;
      draw(game, actor, 1);
      break;
  }
  return true;
}

export function endTurn(game, discardOrder = []) {
  if (game.pending || game.winner !== null) return false;
  const fighter = game.fighters[game.turn];
  const excess = Math.max(0, fighter.hand.length - fighter.life);
  const selected = [...new Set(discardOrder)].filter((index) => Number.isInteger(index) && index >= 0 && index < fighter.hand.length);
  if (selected.length !== excess) return false;
  selected.sort((a, b) => b - a).forEach((index) => spend(game, fighter, index));
  if (excess) game.log.push(`${fighter.name}弃置了 ${excess} 张手牌。`);
  fighter.seal = null;
  fighter.bound = false;
  fighter.controlled = false;
  advance(game);
  return true;
}

function advance(game) {
  do {
    // Turn order cycles through teams. The table layout determines range.
    game.turn = (game.turn + 1) % game.fighters.length;
    if (game.turn === game.player && !game.fighters[game.turn].life) game.round++;
  } while (!game.fighters[game.turn].life);
  startTurn(game);
}

const aiPlayOrder = ['draw', 'clones', 'steal', 'dismantle', 'shuriken', 'cloak', 'vest', 'heal', 'ration', 'feint', 'surprise', 'blast', 'combo', 'breaker', 'throwStar', 'strike'];
const aiDiscardPriority = { 补牌: 1, 治疗: 2, 忍具: 2, 防具: 2, 策略: 2, 反应: 4 };

function discardPriority(id) {
  const card = cards[id];
  if (id === 'blink') return 3;
  if (card.type === '攻击') return card.damage === 2 || card.bypassSubstitution ? 3 : (card.pierce || card.range > 1 ? 1 : 0);
  return aiDiscardPriority[card.type];
}

export function autoTurn(game) {
  if (game.winner !== null) return;
  if (game.pending) {
    const { seat, kind, needed } = game.pending;
    const hand = game.fighters[seat].hand;
    const options = responseOptions(game);
    const preferred = kind === 'defend' ? 'blink' : needed > 1 ? 'ration' : 'heal';
    respond(game, options.find(i => hand[i] === preferred) ?? options[0] ?? null);
    return;
  }
  const actor = game.fighters[game.turn];
  if (actor.ability !== 'nightGuy' || skillTarget(game)?.life <= 3 || actor.life === 2) useSkill(game);
  if (game.pending || game.winner !== null) return;
  for (const id of aiPlayOrder) {
    if (cards[id].slot && actor.equipment[cards[id].slot]) continue;
    let available = actor.hand.filter((card) => card === id).length;
    while (available-- > 0 && actor.hand.includes(id)) {
      const options = targets(game, id).sort((a, b) => {
        const left = game.fighters[a];
        const right = game.fighters[b];
        const lifeGap = left.life - right.life;
        if (lifeGap || cards[id].type !== '攻击') return lifeGap;
        return Number(countersTarget(actor, right)) - Number(countersTarget(actor, left));
      });
      if (!options.length) break;
      if (cards[id].type === '策略') {
        const target = options.find(i => game.fighters[i].equipment.defense)
          ?? options.find(i => game.fighters[i].equipment.tool) ?? options[0];
        play(game, actor.hand.indexOf(id), target, removableZones(game.fighters[target])[0]);
      } else {
        play(game, actor.hand.indexOf(id), options[0]);
      }
      if (game.pending || game.winner !== null) return;
      if (actor.ability === 'extra-attack' && actor.hand.some((card) => cards[card].range)) {
        useSkill(game);
      }
      if (cards[id].slot) break;
    }
  }
  if (!['extra-attack', 'nightGuy'].includes(actor.ability)) useSkill(game);
  const excess = Math.max(0, actor.hand.length - actor.life);
  const discard = actor.hand.map((_, i) => i)
    .sort((a, b) => discardPriority(actor.hand[a]) - discardPriority(actor.hand[b])).slice(0, excess);
  endTurn(game, discard);
}

