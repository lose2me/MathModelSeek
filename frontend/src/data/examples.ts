import type { ExampleItem } from "@/types/api";

export const EXAMPLES: ExampleItem[] = [
  {
    id: "1",
    source: "2023华数杯C题",
    title: "母亲身心健康对婴儿成长的影响",
    description: "围绕心理指标、婴儿睡眠质量和行为特征建立分类与解释模型。",
    tags: ["分类预测", "健康数据", "统计分析"],
  },
  {
    id: "2",
    source: "2025五一杯C题",
    title: "社交媒体平台用户分析问题",
    description: "基于交互日志预测关注行为、在线状态和推荐对象。",
    tags: ["时序行为", "推荐建模", "图结构"],
  },
  {
    id: "3",
    source: "2024高教杯C题",
    title: "农作物种植策略优化",
    description: "结合约束条件、收益目标和资源分配建立优化策略。",
    tags: ["优化决策", "收益分析", "约束规划"],
  },
];
