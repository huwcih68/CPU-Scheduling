import { MemoryAlgorithmIcon } from "./AlgorithmIcons";
import { useMemo, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { ChevronRight } from "lucide-react";
import { ALGORITHM_NAMES, runReplacement } from "./engine/page-replacement";
import type { ReplacementAlgorithm } from "./engine/page-replacement";
import { Disclosure, spring, useMotionTiming } from "./motion";
const principles: Record<ReplacementAlgorithm, { idea: string; rule: string }> =
  {
    fifo: {
      idea: "Thay trang được nạp vào bộ nhớ sớm nhất.",
      rule: "Hit không thay đổi vị trí trong hàng đợi. Trang mới được thêm vào cuối.",
    },
    lru: {
      idea: "Thay trang lâu nhất chưa được truy cập.",
      rule: "Sau mỗi lần truy cập, đưa trang về đầu danh sách gần đây nhất.",
    },
    optimal: {
      idea: "Thay trang có lần truy cập tiếp theo xa nhất trong tương lai.",
      rule: "Trang không xuất hiện trở lại được ưu tiên thay. Hòa thì chọn khung có chỉ số nhỏ nhất.",
    },
    clock: {
      idea: "Quét vòng các khung nhớ, cho trang có bit R = 1 một cơ hội thứ hai.",
      rule: "Khi quét, đặt R = 0 rồi đi tiếp. Chọn khung có R = 0. Trang vừa nạp có R = 1.",
    },
    lfu: {
      idea: "Thay trang có số lần truy cập thấp nhất.",
      rule: "Mặc định đếm trong lần cư trú hiện tại; hòa thì dùng FIFO. Có thể đổi chính sách trong mô phỏng.",
    },
    mfu: {
      idea: "Thay trang có số lần truy cập cao nhất.",
      rule: "Mặc định đếm trong lần cư trú hiện tại; hòa thì dùng FIFO. Có thể đổi sang đếm tích lũy.",
    },
  };
export default function MemoryLearning({
  view,
  onChoose,
}: {
  view: "overview" | "library" | "practice";
  onChoose: (a: ReplacementAlgorithm) => void;
}) {
  const { instant } = useMotionTiming();
  const [algorithm, setAlgorithm] = useState<ReplacementAlgorithm>("fifo"),
    [index, setIndex] = useState(3),
    [answer, setAnswer] = useState<boolean | null>(null);
  const trace = useMemo(
    () => runReplacement(algorithm, 3, [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2]),
    [algorithm],
  );
  const step = trace.steps[index],
    previous = trace.steps[index - 1];
  if (view === "practice")
    return (
      <section className="panel memory-practice">
        <div className="panel-heading">
          <h2>Dự đoán Hit / Fault</h2>
          <span className="muted mono">
            {index + 1} / {trace.steps.length}
          </span>
        </div>
        <div className="practice-content">
          <div className="replacement-algorithms">
            {Object.keys(principles).map((a) => (
              <button
                key={a}
                aria-pressed={algorithm === a}
                onClick={() => {
                  setAlgorithm(a as ReplacementAlgorithm);
                  setAnswer(null);
                }}
              >
                {ALGORITHM_NAMES[a as ReplacementAlgorithm]}
              </button>
            ))}
          </div>
          <p>
            Ba khung nhớ trước khi truy cập trang{" "}
            <b className="mono">{step.page}</b>:
          </p>
          <div className="practice-frames">
            {previous.frames.map((p, i) => (
              <span key={i}>
                <small>FRAME {i + 1}</small>
                <strong>{p ?? "—"}</strong>
              </span>
            ))}
          </div>
          <div className="run-actions">
            <button
              className="secondary"
              aria-pressed={answer === true}
              onClick={() => setAnswer(true)}
            >
              Page Hit
            </button>
            <button
              className="secondary"
              aria-pressed={answer === false}
              onClick={() => setAnswer(false)}
            >
              Page Fault
            </button>
            <button
              className="text-button"
              onClick={() => {
                setIndex((i) => (i >= trace.steps.length - 1 ? 1 : i + 1));
                setAnswer(null);
              }}
            >
              Bước tiếp <ChevronRight size={16} />
            </button>
          </div>
          {answer !== null && (
            <motion.div
              className="practice-feedback"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
            >
              <strong>
                {answer === step.hit ? "Chính xác" : "Cần xem lại"}
              </strong>
              <p>{step.reason}</p>
              <p className="mono">
                [{step.frames.map((p) => p ?? "—").join(", ")}]
              </p>
            </motion.div>
          )}
        </div>
      </section>
    );
  return (
    <LayoutGroup>
      <div className="algo-grid">
        {(Object.keys(principles) as ReplacementAlgorithm[]).map((a, i) => (
          <motion.article
            layout
            className="panel algorithm-item"
            key={a}
            initial={instant ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={instant ? undefined : { y: -3 }}
            transition={{ delay: instant ? 0 : i * 0.045, layout: spring }}
          >
            <button className="algorithm-open" onClick={() => onChoose(a)}>
              <MemoryAlgorithmIcon algorithm={a} />
              <h2>{ALGORITHM_NAMES[a]}</h2>
              <ChevronRight size={18} />
            </button>
            <p className="memory-principle">{principles[a].idea}</p>
            <Disclosure
              title={view === "library" ? "Quy tắc và xử lý hòa" : "Nguyên lý"}
              defaultOpen={view === "library"}
              className="algorithm-help"
            >
              <p>{principles[a].rule}</p>
            </Disclosure>
          </motion.article>
        ))}
      </div>
    </LayoutGroup>
  );
}
