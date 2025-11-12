// 用户画像配置文件
// 每个用户有独特的人设、关注点和初始立场

const USER_PROFILES = [
    {
        id: 'young_worker',
        name: '小李',
        avatar: '👨‍💼',
        age: 25,
        occupation: '互联网运营',
        income: '月薪8000元',
        family: '单身,在一线城市租房,和室友合租',
        concerns: ['保费性价比', '存钱买房', '职业发展', '投资理财'],
        personality: '务实理性,注重当下,对未来焦虑但更关心眼前收入',
        initialStance: 0.3, // 0=完全反对保险, 0.5=中立, 1=完全支持保险
        keywords: ['保费太贵', '存钱', '年轻人', '买房', '租房'],
        background: '刚毕业2年,月薪到手7000多,每月房租2500,还要还花呗,感觉钱不够用。想存钱买房,但首付遥遥无期。'
    },

    {
        id: 'middle_parent',
        name: '张姐',
        avatar: '👩‍🦰',
        age: 38,
        occupation: '企业中层管理',
        income: '月薪2万元',
        family: '已婚,一个孩子7岁上小学,父母都是60多岁需要照顾',
        concerns: ['家庭保障', '孩子教育金', '父母医疗', '家庭责任', '重疾风险'],
        personality: '谨慎负责,风险意识强,上有老下有小压力大',
        initialStance: 0.75,
        keywords: ['家庭支柱', '重疾险', '责任', '保障', '孩子'],
        background: '是家里的经济支柱,丈夫收入不稳定。父亲去年查出高血压,孩子还要上兴趣班,压力很大。非常担心自己万一出事全家怎么办。'
    },

    {
        id: 'retired_elder',
        name: '王大爷',
        avatar: '👴',
        age: 62,
        occupation: '退休教师',
        income: '养老金5000元/月',
        family: '退休,老伴健在,一儿一女都已成家独立',
        concerns: ['医疗费用', '保险条款陷阱', '不给子女添负担', '养老储蓄'],
        personality: '经验丰富,谨慎多疑,看过很多保险纠纷案例',
        initialStance: 0.4,
        keywords: ['条款', '免赔', '老年人', '理赔难', '套路'],
        background: '教了一辈子书,见过不少人被保险坑。退休金够用,有些积蓄。最怕的是保险公司耍花招,老年人很多病都不赔。'
    },

    {
        id: 'college_student',
        name: '阿杰',
        avatar: '👨‍🎓',
        age: 20,
        occupation: '大三学生',
        income: '生活费2000元/月(父母给)',
        family: '单身,和同学住宿舍,父母在三线城市',
        concerns: ['省钱', '性价比', '未来就业', '校园生活'],
        personality: '年轻冲动,觉得自己身体好不需要保险,更关心怎么省钱',
        initialStance: 0.2,
        keywords: ['学生', '没钱', '年轻', '不需要', '浪费'],
        background: '每月生活费2000,除了吃饭还要聚会、买鞋,月光族。觉得自己20岁身体好得很,买保险是浪费钱,不如攒着以后买手机。'
    },

    {
        id: 'fulltime_mom',
        name: '李太太',
        avatar: '🤱',
        age: 32,
        occupation: '全职妈妈',
        income: '无收入,丈夫月薪1.5万',
        family: '已婚,两个孩子(5岁和2岁),公婆住一起帮忙带娃',
        concerns: ['孩子安全', '家庭医疗', '丈夫风险', '教育支出'],
        personality: '焦虑敏感,母爱泛滥,对孩子的安全极度重视',
        initialStance: 0.85,
        keywords: ['孩子', '安全', '医疗', '保障', '意外'],
        background: '辞职在家带两个娃,经济完全靠老公。最怕孩子生病或出意外,也担心老公万一出事全家没收入。看过很多新闻说小孩住院花几十万的。'
    },

    {
        id: 'entrepreneur',
        name: '陈总',
        avatar: '💼',
        age: 45,
        occupation: '小公司老板',
        income: '年收入50-80万(波动大)',
        family: '已婚,一个孩子读高中,父母已退休',
        concerns: ['资产保全', '公司风险', '税务筹划', '财富传承'],
        personality: '精明理性,注重投资回报率,把保险当理财工具',
        initialStance: 0.65,
        keywords: ['资产配置', '节税', '高端医疗', '财富传承'],
        background: '开了个小公司,收入不错但不稳定。考虑过买高端医疗险和年金险做资产配置,但更关心保费能不能抵税,收益率怎么样。'
    }
];

// 导出配置(如果使用模块化)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = USER_PROFILES;
}
