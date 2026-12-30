/**
 * 纯函数几何工具：处理独立于 AI 工作流 `edges` 的标注箭头节点（`arrow`）。
 * 采用“包围盒归一化 + 节点局部起止点”方案，这样 React Flow 拖动/选中/缩放
 * 与普通节点一致，同时不会与带有语义端口的数据流连线产生心智混淆。
 */
/** 创建新标注箭头时的最小世界坐标长度（过短点击视为误触）。 */
export declare const ARROW_MIN_LENGTH = 12;
export interface ArrowEndpoints {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}
export interface NormalizedArrowBox {
    x: number;
    y: number;
    width: number;
    height: number;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
}
export interface ArrowHeadGeometry {
    shaftEndX: number;
    shaftEndY: number;
    tipX: number;
    tipY: number;
    leftX: number;
    leftY: number;
    rightX: number;
    rightY: number;
}
/**
 * 将世界坐标起止点归一化为节点包围盒和局部坐标。
 * 保留足够内边距，确保水平/垂直箭头及三角形箭头尖端不会被裁剪。
 */
export declare function normalizeArrowPoints(x1: number, y1: number, x2: number, y2: number, strokeWidth: number): NormalizedArrowBox;
/** 将箭头节点局部起止点还原为世界坐标。 */
export declare function arrowWorldEndpoints(node: {
    position: {
        x: number;
        y: number;
    };
    data: {
        startX: number;
        startY: number;
        endX: number;
        endY: number;
    };
}): ArrowEndpoints;
/**
 * 计算箭杆终点与实心三角箭头顶点。
 * 箭杆略微回缩到三角底边内侧，避免粗圆头描边从尖端溢出。
 */
export declare function arrowHeadGeometry(startX: number, startY: number, endX: number, endY: number, strokeWidth: number): ArrowHeadGeometry | null;
/** 判断世界坐标点是否命中箭头线段附近（供橡皮擦精确擦除，避免误删对角空白区）。 */
export declare function pointHitsArrowNode(wx: number, wy: number, node: {
    position: {
        x: number;
        y: number;
    };
    data: {
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        strokeWidth: number;
    };
}, tolerance?: number): boolean;
