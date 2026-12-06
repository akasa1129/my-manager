
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const DEFAULT_CATEGORIES = ["仕事", "勉強", "プライベート", "買い物", "その他"];
const DEFAULT_LISTS = ["受信箱", "今週やること", "いつかやること"];

const makeId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const readStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved !== null ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.error(`${key} の読み込みに失敗しました`, error);
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`${key} の保存に失敗しました`, error);
    alert("データを保存できませんでした。ブラウザの空き容量を確認してください。");
  }
};

function App() {
  const [page, setPage] = useState("home");

  // データ
  const [tasks, setTasks] = useState(() => readStorage("tasks", []));
  const [categories, setCategories] = useState(() =>
    readStorage("categories", DEFAULT_CATEGORIES)
  );
  const [todoLists, setTodoLists] = useState(() =>
    readStorage("todoLists", DEFAULT_LISTS)
  );
  const [schedules, setSchedules] = useState(() =>
    readStorage("schedules", [])
  );
  const [habits, setHabits] = useState(() =>
    readStorage("habits", [])
  );
  const [goals, setGoals] = useState(() =>
    readStorage("goals", [])
  );
  const [journals, setJournals] = useState(() =>
    readStorage("journals", [])
  );

  // ToDoの設定
  const [selectedCategory, setSelectedCategory] = useState("すべて");
  const [selectedList, setSelectedList] = useState("すべて");
  const [taskSearch, setTaskSearch] = useState("");
  const [taskStatus, setTaskStatus] = useState("すべて");
  const [taskSort, setTaskSort] = useState("期限が近い順");
  const [editingTask, setEditingTask] = useState(null);

  const [taskForm, setTaskForm] = useState({
    title: "",
    category: DEFAULT_CATEGORIES[0],
    list: DEFAULT_LISTS[0],
    priority: "中",
    dueDate: "",
    notes: "",
  });

  // カテゴリー・リスト管理
  const [newCategory, setNewCategory] = useState("");
  const [newList, setNewList] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingList, setEditingList] = useState(null);
  const [categoryEditValue, setCategoryEditValue] = useState("");
  const [listEditValue, setListEditValue] = useState("");

  // その他のフォーム
  const [scheduleForm, setScheduleForm] = useState({
    title: "",
    date: "",
    time: "",
  });

  const [habitName, setHabitName] = useState("");

  // 目標フォーム
  const [goalForm, setGoalForm] = useState({
    title: "",
    details: "",
    status: "未着手",
    subGoals: [],
  });

  const [newSubGoal, setNewSubGoal] = useState("");
  const [editingGoal, setEditingGoal] = useState(null);

  const [journalForm, setJournalForm] = useState({
    title: "",
    content: "",
  });

  const [calendarDate, setCalendarDate] = useState(new Date());

  // データ自動保存
  useEffect(() => writeStorage("tasks", tasks), [tasks]);
  useEffect(() => writeStorage("categories", categories), [categories]);
  useEffect(() => writeStorage("todoLists", todoLists), [todoLists]);
  useEffect(() => writeStorage("schedules", schedules), [schedules]);
  useEffect(() => writeStorage("habits", habits), [habits]);
  useEffect(() => writeStorage("goals", goals), [goals]);
  useEffect(() => writeStorage("journals", journals), [journals]);

  // 日付
  const today = getLocalDate();

  const todayText = new Date().toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  // タスク集計
  const completedCount = tasks.filter((task) => task.completed).length;
  const remainingCount = tasks.length - completedCount;

  const progress = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;

  // タスク絞り込み・並び替え
  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    if (selectedCategory !== "すべて") {
      result = result.filter(
        (task) => task.category === selectedCategory
      );
    }

    if (selectedList !== "すべて") {
      result = result.filter(
        (task) => task.list === selectedList
      );
    }

    if (taskStatus === "未完了") {
      result = result.filter((task) => !task.completed);
    }

    if (taskStatus === "完了") {
      result = result.filter((task) => task.completed);
    }

    if (taskSearch.trim()) {
      const word = taskSearch.trim().toLowerCase();

      result = result.filter((task) =>
        `${task.title || ""} ${task.notes || ""}`
          .toLowerCase()
          .includes(word)
      );
    }

    if (taskSort === "期限が近い順") {
      result.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    if (taskSort === "優先度順") {
      const rank = { 高: 0, 中: 1, 低: 2 };

      result.sort(
        (a, b) =>
          (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1)
      );
    }

    if (taskSort === "新しい順") {
      result.reverse();
    }

    return result;
  }, [
    tasks,
    selectedCategory,
    selectedList,
    taskStatus,
    taskSearch,
    taskSort,
  ]);

  // ページ移動
  const openPage = (nextPage) => {
    setPage(nextPage);
    setEditingTask(null);
    setEditingGoal(null);
  };

  // タスクフォーム初期化
  const resetTaskForm = () => {
    setTaskForm({
      title: "",
      category: categories[0] || "",
      list: todoLists[0] || "",
      priority: "中",
      dueDate: "",
      notes: "",
    });

    setEditingTask(null);
  };

  // タスク追加・編集
  const saveTask = (event) => {
    event.preventDefault();

    const title = taskForm.title.trim();
    if (!title) return;

    const data = {
      ...taskForm,
      title,
    };

    if (editingTask) {
      setTasks((current) =>
        current.map((task) =>
          task.id === editingTask
            ? { ...task, ...data }
            : task
        )
      );
    } else {
      setTasks((current) => [
        {
          id: makeId(),
          ...data,
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
    }

    resetTaskForm();
  };

  // タスク編集開始
  const startEditTask = (task) => {
    setEditingTask(task.id);

    setTaskForm({
      title: task.title || "",
      category: task.category || categories[0] || "",
      list: task.list || todoLists[0] || "",
      priority: task.priority || "中",
      dueDate: task.dueDate || "",
      notes: task.notes || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // タスク完了切り替え
  const toggleTask = (id) => {
    setTasks((current) =>
      current.map((task) =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  };

  // タスク削除
  const deleteTask = (id) => {
    if (!window.confirm("このタスクを削除しますか？")) return;

    setTasks((current) =>
      current.filter((task) => task.id !== id)
    );

    if (editingTask === id) {
      resetTaskForm();
    }
  };

  // カテゴリー追加
  const addCategory = (event) => {
    event.preventDefault();

    const value = newCategory.trim();

    if (!value) return;

    if (categories.includes(value)) {
      alert("同じカテゴリーが既に存在します。");
      return;
    }

    setCategories((current) => [...current, value]);
    setNewCategory("");
  };

  // カテゴリー変更
  const renameCategory = (oldName) => {
    const value = categoryEditValue.trim();

    if (!value) return;

    if (categories.includes(value) && value !== oldName) {
      alert("同じ名前のカテゴリーが既に存在します。");
      return;
    }

    setCategories((current) =>
      current.map((item) =>
        item === oldName ? value : item
      )
    );

    setTasks((current) =>
      current.map((task) =>
        task.category === oldName
          ? { ...task, category: value }
          : task
      )
    );

    setTaskForm((current) =>
      current.category === oldName
        ? { ...current, category: value }
        : current
    );

    if (selectedCategory === oldName) {
      setSelectedCategory(value);
    }

    setEditingCategory(null);
    setCategoryEditValue("");
  };

  // カテゴリー削除
  const deleteCategory = (name) => {
    if (categories.length <= 1) {
      alert("カテゴリーは最低1つ必要です。");
      return;
    }

    if (
      !window.confirm(
        `「${name}」を削除しますか？タスクは別のカテゴリーに移動します。`
      )
    ) return;

    const replacement = categories.find(
      (item) => item !== name
    );

    setCategories((current) =>
      current.filter((item) => item !== name)
    );

    setTasks((current) =>
      current.map((task) =>
        task.category === name
          ? { ...task, category: replacement }
          : task
      )
    );

    setTaskForm((current) =>
      current.category === name
        ? { ...current, category: replacement }
        : current
    );

    if (selectedCategory === name) {
      setSelectedCategory("すべて");
    }

    if (editingCategory === name) {
      setEditingCategory(null);
      setCategoryEditValue("");
    }
  };

  // リスト追加
  const addList = (event) => {
    event.preventDefault();

    const value = newList.trim();

    if (!value) return;

    if (todoLists.includes(value)) {
      alert("同じ名前のリストが既に存在します。");
      return;
    }

    setTodoLists((current) => [...current, value]);
    setNewList("");
  };

  // リスト変更
  const renameList = (oldName) => {
    const value = listEditValue.trim();

    if (!value) return;

    if (todoLists.includes(value) && value !== oldName) {
      alert("同じ名前のリストが既に存在します。");
      return;
    }

    setTodoLists((current) =>
      current.map((item) =>
        item === oldName ? value : item
      )
    );

    setTasks((current) =>
      current.map((task) =>
        task.list === oldName
          ? { ...task, list: value }
          : task
      )
    );

    setTaskForm((current) =>
      current.list === oldName
        ? { ...current, list: value }
        : current
    );

    if (selectedList === oldName) {
      setSelectedList(value);
    }

    setEditingList(null);
    setListEditValue("");
  };

  // リスト削除
  const deleteList = (name) => {
    if (todoLists.length <= 1) {
      alert("リストは最低1つ必要です。");
      return;
    }

    if (
      !window.confirm(
        `「${name}」を削除しますか？タスクは別のリストに移動します。`
      )
    ) return;

    const replacement = todoLists.find(
      (item) => item !== name
    );

    setTodoLists((current) =>
      current.filter((item) => item !== name)
    );

    setTasks((current) =>
      current.map((task) =>
        task.list === name
          ? { ...task, list: replacement }
          : task
      )
    );

    setTaskForm((current) =>
      current.list === name
        ? { ...current, list: replacement }
        : current
    );

    if (selectedList === name) {
      setSelectedList("すべて");
    }

    if (editingList === name) {
      setEditingList(null);
      setListEditValue("");
    }
  };

  // 予定追加
  const addSchedule = (event) => {
    event.preventDefault();

    if (!scheduleForm.title.trim() || !scheduleForm.date) {
      alert("予定名と日付を入力してください。");
      return;
    }

    setSchedules((current) => [
      ...current,
      {
        id: makeId(),
        ...scheduleForm,
        title: scheduleForm.title.trim(),
      },
    ]);

    setScheduleForm({
      title: "",
      date: "",
      time: "",
    });
  };

  // 習慣追加
  const addHabit = (event) => {
    event.preventDefault();

    const name = habitName.trim();

    if (!name) return;

    setHabits((current) => [
      ...current,
      {
        id: makeId(),
        name,
        completedDates: [],
      },
    ]);

    setHabitName("");
  };

  // 習慣達成記録
  const toggleHabit = (habit) => {
    setHabits((current) =>
      current.map((item) => {
        if (item.id !== habit.id) return item;

        const dates = item.completedDates || [];

        const updated = dates.includes(today)
          ? dates.filter((date) => date !== today)
          : [...dates, today];

        return {
          ...item,
          completedDates: updated,
        };
      })
    );
  };

  // 目標フォーム初期化
  const resetGoalForm = () => {
    setGoalForm({
      title: "",
      details: "",
      status: "未着手",
      subGoals: [],
    });

    setNewSubGoal("");
    setEditingGoal(null);
  };

  // 小目標追加
  const addSubGoal = () => {
    const value = newSubGoal.trim();

    if (!value) return;

    setGoalForm((current) => ({
      ...current,
      subGoals: [
        ...current.subGoals,
        {
          id: makeId(),
          title: value,
          completed: false,
        },
      ],
    }));

    setNewSubGoal("");
  };

  // 小目標削除（フォーム内）
  const deleteSubGoalFromForm = (subGoalId) => {
    setGoalForm((current) => ({
      ...current,
      subGoals: current.subGoals.filter(
        (sub) => sub.id !== subGoalId
      ),
    }));
  };

  // 目標保存
  const saveGoal = (event) => {
    event.preventDefault();

    const title = goalForm.title.trim();

    if (!title) return;

    const goalData = {
      ...goalForm,
      title,
      subGoals: goalForm.subGoals.map((sub) => ({
        ...sub,
      })),
    };

    if (editingGoal) {
      setGoals((current) =>
        current.map((goal) =>
          goal.id === editingGoal
            ? { ...goal, ...goalData }
            : goal
        )
      );
    } else {
      setGoals((current) => [
        {
          id: makeId(),
          ...goalData,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
    }

    resetGoalForm();
  };

  // 目標編集
  const startEditGoal = (goal) => {
    setEditingGoal(goal.id);

    const oldSubGoals = goal.subGoals || [];

    setGoalForm({
      title: goal.title || goal.name || "",
      details: goal.details || "",
      status:
        goal.status ||
        (Number(goal.progress) >= 100 ? "達成" : "未着手"),
      subGoals: oldSubGoals.map((sub) => ({
        ...sub,
        id: sub.id || makeId(),
        title: sub.title || sub.name || "",
        completed: Boolean(sub.completed),
      })),
    });

    setNewSubGoal("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // 小目標の達成状態変更
  const toggleSubGoal = (goalId, subGoalId) => {
    setGoals((current) =>
      current.map((goal) => {
        if (goal.id !== goalId) return goal;

        const updatedSubGoals = (goal.subGoals || []).map((sub) =>
          sub.id === subGoalId
            ? { ...sub, completed: !sub.completed }
            : sub
        );

        const completedCount = updatedSubGoals.filter(
          (sub) => sub.completed
        ).length;

        const allCompleted =
          updatedSubGoals.length > 0 &&
          completedCount === updatedSubGoals.length;

        return {
          ...goal,
          subGoals: updatedSubGoals,
          status: allCompleted ? "達成" : "進行中",
        };
      })
    );
  };

  // 目標の達成率計算
  const getGoalProgress = (goal) => {
    const subGoals = goal.subGoals || [];

    if (subGoals.length > 0) {
      const completed = subGoals.filter(
        (sub) => sub.completed
      ).length;

      return Math.round(
        (completed / subGoals.length) * 100
      );
    }

    // 以前の目標データとの互換性
    return Math.min(
      100,
      Math.max(0, Number(goal.progress) || 0)
    );
  };

  // 目標削除
  const deleteGoal = (id) => {
    if (!window.confirm("この目標を削除しますか？")) return;

    setGoals((current) =>
      current.filter((goal) => goal.id !== id)
    );

    if (editingGoal === id) {
      resetGoalForm();
    }
  };

  // 日記追加
  const addJournal = (event) => {
    event.preventDefault();

    const title = journalForm.title.trim();
    const content = journalForm.content.trim();

    if (!title && !content) {
      alert("タイトルまたは内容を入力してください。");
      return;
    }

    setJournals((current) => [
      {
        id: makeId(),
        title,
        content,
        date: today,
        createdAt: new Date().toISOString(),
      },
      ...current,
    ]);

    setJournalForm({
      title: "",
      content: "",
    });
  };

  // 共通削除処理
  const deleteItem = (setter, id) => {
    if (!window.confirm("削除してもよろしいですか？")) {
      return;
    }

    setter((current) =>
      current.filter((item) => item.id !== id)
    );
  };

  // メニュー
  const menuGroups = [
    {
      label: "WORKSPACE",
      items: [
        { id: "home", label: "Dashboard", icon: "⌂" },
        { id: "todo", label: "ToDo", icon: "✓" },
        { id: "schedule", label: "Schedule", icon: "◷" },
        { id: "calendar", label: "Calendar", icon: "▦" },
      ],
    },
    {
      label: "PERSONAL",
      items: [
        { id: "habits", label: "Habits", icon: "✳" },
        { id: "goals", label: "Goals", icon: "◎" },
        { id: "journal", label: "Journal", icon: "▤" },
      ],
    },
  ];

  const pageTitles = {
    home: "Dashboard",
    todo: "ToDo",
    schedule: "Schedule",
    calendar: "Calendar",
    habits: "Habits",
    goals: "Goals",
    journal: "Journal",
  };

  // カレンダー計算
  const monthStart = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth(),
    1
  );

  const monthDays = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth() + 1,
    0
  ).getDate();

  const firstDay = monthStart.getDay();

  const calendarCells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: monthDays }, (_, i) => i + 1),
  ];

  while (calendarCells.length % 7 !== 0) {
    calendarCells.push(null);
  }

  const schedulesForDate = (date) =>
    schedules
      .filter((item) => item.date === date)
      .sort((a, b) =>
        (a.time || "00:00").localeCompare(b.time || "00:00")
      );

  // 今日のタスク
  const todayTasks = tasks.filter(
    (task) => task.dueDate === today && !task.completed
  );

  // 今日の予定
  const todaySchedules = schedulesForDate(today);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div>
            <div className="brand-name">My Manager</div>
            <div className="brand-caption">PERSONAL WORKSPACE</div>
          </div>
        </div>

        <div className="sidebar-label">MENU</div>

        {menuGroups.map((group) => (
          <div className="menu-group" key={group.label}>
            <div className="menu-group-label">{group.label}</div>

            {group.items.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`nav-item ${page === item.id ? "active" : ""}`}
                onClick={() => openPage(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>

                {item.id === "todo" && remainingCount > 0 && (
                  <span className="nav-count">{remainingCount}</span>
                )}
              </button>
            ))}
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="sidebar-bottom-icon">✦</div>
          <div>
            <strong>Make today count.</strong>
            <p>小さな積み重ねを大切に。</p>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            My Manager <span>/</span> {pageTitles[page]}
          </div>
          <div className="topbar-date">{todayText}</div>
        </header>

        <div className="page-content">

          {/* DASHBOARD */}
          {page === "home" && (
            <section>
              <div className="welcome-row">
                <div>
                  <div className="eyebrow">YOUR PERSONAL SPACE</div>
                  <h1>Welcome back!</h1>
                  <p className="page-subtitle">
                    今日も一歩ずつ進めていきましょう。
                  </p>
                </div>

                <div className="welcome-date">
                  <span>今日の日付</span>
                  <strong>{todayText}</strong>
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Tasks</span>
                    <span className="stat-icon lavender">☷</span>
                  </div>
                  <strong className="stat-number">{tasks.length}</strong>
                  <span className="stat-foot">登録されているタスク</span>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Completed</span>
                    <span className="stat-icon green">✓</span>
                  </div>
                  <strong className="stat-number">{completedCount}</strong>
                  <span className="stat-foot">完了したタスク</span>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Progress</span>
                    <span className="stat-icon blue">↗</span>
                  </div>
                  <strong className="stat-number">
                    {progress}<small>%</small>
                  </strong>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="section-heading-row">
                <div>
                  <div className="eyebrow">QUICK ACCESS</div>
                  <h2>My Tools</h2>
                  <p className="section-description">
                    使いたい機能を選択してください。
                  </p>
                </div>
              </div>

              <div className="tools-grid">
                {[
                  ["todo", "ToDo", "タスクを整理して、やるべきことを明確に。", "✓", "tool-purple"],
                  ["schedule", "Schedule", "日々の予定やイベントを管理。", "◷", "tool-blue"],
                  ["habits", "Habits", "毎日の習慣を記録して継続。", "✳", "tool-green"],
                  ["goals", "Goals", "目標を設定して達成度を確認。", "◎", "tool-orange"],
                  ["journal", "Journal", "日々の出来事や気づきを記録。", "▤", "tool-pink"],
                  ["calendar", "Calendar", "予定をカレンダーで一覧表示。", "▦", "tool-indigo"],
                ].map(([id, title, description, icon, color]) => (
                  <button
                    type="button"
                    className="tool-card"
                    key={id}
                    onClick={() => openPage(id)}
                  >
                    <span className={`tool-icon ${color}`}>{icon}</span>
                    <span className="tool-card-title">{title}</span>
                    <span className="tool-card-description">{description}</span>
                    <span className="tool-arrow">→</span>
                  </button>
                ))}
              </div>

              <div className="dashboard-bottom-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>今日のタスク</h3>
                      <p>期限が今日のタスク</p>
                    </div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => openPage("todo")}
                    >
                      すべて見る →
                    </button>
                  </div>

                  {todayTasks.length === 0 ? (
                    <div className="empty-small">
                      今日が期限の未完了タスクはありません。
                    </div>
                  ) : (
                    todayTasks.map((task) => (
                      <div className="mini-task" key={task.id}>
                        <span className="mini-dot" />
                        <span>{task.title}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>今日の予定</h3>
                      <p>本日のスケジュール</p>
                    </div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => openPage("schedule")}
                    >
                      すべて見る →
                    </button>
                  </div>

                  {todaySchedules.length === 0 ? (
                    <div className="empty-small">
                      今日の予定はありません。
                    </div>
                  ) : (
                    todaySchedules.map((item) => (
                      <div className="mini-task" key={item.id}>
                        <span className="schedule-time">
                          {item.time || "終日"}
                        </span>
                        <span>{item.title}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* TODO */}
          {page === "todo" && (
            <section>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">STAY ORGANIZED</div>
                  <h1>ToDo</h1>
                  <p className="page-subtitle">
                    タスクを整理して、ひとつずつ進めましょう。
                  </p>
                </div>

                <div className="heading-summary">
                  <strong>{remainingCount}</strong>
                  <span>件の未完了タスク</span>
                </div>
              </div>

              <div className="todo-layout">
                <aside className="todo-sidebar">
                  <div className="todo-side-section">
                    <div className="todo-side-title">リスト</div>

                    <button
                      type="button"
                      className={`todo-side-item ${selectedList === "すべて" ? "selected" : ""}`}
                      onClick={() => setSelectedList("すべて")}
                    >
                      <span>▤</span> すべてのタスク
                      <small>{tasks.length}</small>
                    </button>

                    {todoLists.map((list) => (
                      <button
                        type="button"
                        key={list}
                        className={`todo-side-item ${selectedList === list ? "selected" : ""}`}
                        onClick={() => setSelectedList(list)}
                      >
                        <span>▱</span> {list}
                        <small>
                          {tasks.filter((task) => task.list === list).length}
                        </small>
                      </button>
                    ))}
                  </div>

                  <div className="todo-side-section">
                    <div className="todo-side-title">カテゴリー</div>

                    <button
                      type="button"
                      className={`todo-side-item ${selectedCategory === "すべて" ? "selected" : ""}`}
                      onClick={() => setSelectedCategory("すべて")}
                    >
                      <span>◈</span> すべて
                    </button>

                    {categories.map((category) => (
                      <button
                        type="button"
                        key={category}
                        className={`todo-side-item ${selectedCategory === category ? "selected" : ""}`}
                        onClick={() => setSelectedCategory(category)}
                      >
                        <span>◈</span> {category}
                        <small>
                          {tasks.filter((task) => task.category === category).length}
                        </small>
                      </button>
                    ))}
                  </div>

                  <div className="todo-manage-link">
                    <span>⚙</span>
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById("management-area")
                          ?.scrollIntoView({ behavior: "smooth" })
                      }
                    >
                      カテゴリー・リスト管理
                    </button>
                  </div>
                </aside>

                <div className="todo-main">
                  <div className="panel task-create-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>{editingTask ? "タスクを編集" : "新しいタスク"}</h3>
                        <p>必要な情報を入力してください。</p>
                      </div>

                      {editingTask && (
                        <button
                          type="button"
                          className="text-button"
                          onClick={resetTaskForm}
                        >
                          編集をキャンセル
                        </button>
                      )}
                    </div>

                    <form onSubmit={saveTask} className="task-form">
                      <label className="full-field">
                        タスク名
                        <input
                          value={taskForm.title}
                          onChange={(e) =>
                            setTaskForm({
                              ...taskForm,
                              title: e.target.value,
                            })
                          }
                          placeholder="例：レポートを提出する"
                          required
                        />
                      </label>

                      <div className="form-grid">
                        <label>
                          カテゴリー
                          <select
                            value={taskForm.category}
                            onChange={(e) =>
                              setTaskForm({
                                ...taskForm,
                                category: e.target.value,
                              })
                            }
                          >
                            {categories.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label>
                          リスト
                          <select
                            value={taskForm.list}
                            onChange={(e) =>
                              setTaskForm({
                                ...taskForm,
                                list: e.target.value,
                              })
                            }
                          >
                            {todoLists.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label>
                          優先度
                          <select
                            value={taskForm.priority}
                            onChange={(e) =>
                              setTaskForm({
                                ...taskForm,
                                priority: e.target.value,
                              })
                            }
                          >
                            <option>高</option>
                            <option>中</option>
                            <option>低</option>
                          </select>
                        </label>

                        <label>
                          期限
                          <input
                            type="date"
                            value={taskForm.dueDate}
                            onChange={(e) =>
                              setTaskForm({
                                ...taskForm,
                                dueDate: e.target.value,
                              })
                            }
                          />
                        </label>
                      </div>

                      <label className="full-field">
                        メモ
                        <textarea
                          rows="2"
                          value={taskForm.notes}
                          onChange={(e) =>
                            setTaskForm({
                              ...taskForm,
                              notes: e.target.value,
                            })
                          }
                          placeholder="補足や詳細（任意）"
                        />
                      </label>

                      <div className="form-actions">
                        <button className="primary-button" type="submit">
                          {editingTask ? "変更を保存" : "+ タスクを追加"}
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="task-toolbar">
                    <div className="search-box">
                      <span>⌕</span>
                      <input
                        value={taskSearch}
                        onChange={(e) => setTaskSearch(e.target.value)}
                        placeholder="タスクを検索..."
                      />
                    </div>

                    <select
                      value={taskStatus}
                      onChange={(e) => setTaskStatus(e.target.value)}
                      aria-label="状態で絞り込み"
                    >
                      <option>すべて</option>
                      <option>未完了</option>
                      <option>完了</option>
                    </select>

                    <select
                      value={taskSort}
                      onChange={(e) => setTaskSort(e.target.value)}
                      aria-label="並び替え"
                    >
                      <option>期限が近い順</option>
                      <option>優先度順</option>
                      <option>新しい順</option>
                    </select>
                  </div>

                  <div className="task-list-header">
                    <h3>タスク一覧</h3>
                    <span>{filteredTasks.length} 件</span>
                  </div>

                  <div className="task-list">
                    {filteredTasks.length === 0 ? (
                      <div className="empty-state">
                        <div className="empty-icon">✓</div>
                        <strong>タスクはありません</strong>
                        <p>
                          新しいタスクを追加するか、検索条件を変更してください。
                        </p>
                      </div>
                    ) : (
                      filteredTasks.map((task) => (
                        <article
                          className={`task-row ${task.completed ? "is-completed" : ""}`}
                          key={task.id}
                        >
                          <button
                            type="button"
                            className={`task-check ${task.completed ? "checked" : ""}`}
                            onClick={() => toggleTask(task.id)}
                            aria-label="完了状態を切り替え"
                          >
                            {task.completed ? "✓" : ""}
                          </button>

                          <div className="task-info">
                            <div className="task-title-line">
                              <strong>{task.title}</strong>

                              {task.dueDate && (
                                <span
                                  className={`due-label ${
                                    task.dueDate < today && !task.completed
                                      ? "overdue"
                                      : ""
                                  }`}
                                >
                                  {task.dueDate < today && !task.completed
                                    ? "期限超過 · "
                                    : ""}
                                  {task.dueDate}
                                </span>
                              )}
                            </div>

                            {task.notes && (
                              <p className="task-notes">{task.notes}</p>
                            )}

                            <div className="task-tags">
                              <span className="tag">
                                {task.category || "未分類"}
                              </span>
                              <span className="tag tag-list">
                                {task.list || "受信箱"}
                              </span>
                              <span
                                className={`priority priority-${task.priority || "中"}`}
                              >
                                優先度：{task.priority || "中"}
                              </span>
                            </div>
                          </div>

                          <div className="task-actions">
                            <button
                              type="button"
                              onClick={() => startEditTask(task)}
                              aria-label="編集"
                            >
                              編集
                            </button>
                            <button
                              type="button"
                              className="delete-text"
                              onClick={() => deleteTask(task.id)}
                              aria-label="削除"
                            >
                              削除
                            </button>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="management-area" id="management-area">
                <div className="section-heading-row">
                  <div>
                    <div className="eyebrow">CUSTOMIZE</div>
                    <h2>カテゴリー・リスト管理</h2>
                    <p className="section-description">
                      自分の使いやすい分類にカスタマイズできます。
                    </p>
                  </div>
                </div>

                <div className="management-grid">
                  <div className="panel">
                    <h3>カテゴリー</h3>

                    <form className="inline-add-form" onSubmit={addCategory}>
                      <input
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="カテゴリー名を入力"
                      />
                      <button className="primary-button" type="submit">
                        追加
                      </button>
                    </form>

                    <div className="management-list">
                      {categories.map((item) => (
                        <div className="management-item" key={item}>
                          {editingCategory === item ? (
                            <form
                              className="management-edit-form"
                              onSubmit={(e) => {
                                e.preventDefault();
                                renameCategory(item);
                              }}
                            >
                              <input
                                autoFocus
                                value={categoryEditValue}
                                onChange={(e) =>
                                  setCategoryEditValue(e.target.value)
                                }
                              />
                              <button type="submit">保存</button>
                              <button
                                type="button"
                                className="cancel-button"
                                onClick={() => setEditingCategory(null)}
                              >
                                取消
                              </button>
                            </form>
                          ) : (
                            <>
                              <span>◈ {item}</span>
                              <div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCategory(item);
                                    setCategoryEditValue(item);
                                  }}
                                >
                                  編集
                                </button>
                                <button
                                  type="button"
                                  className="delete-text"
                                  onClick={() => deleteCategory(item)}
                                >
                                  削除
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="panel">
                    <h3>リスト</h3>

                    <form className="inline-add-form" onSubmit={addList}>
                      <input
                        value={newList}
                        onChange={(e) => setNewList(e.target.value)}
                        placeholder="リスト名を入力"
                      />
                      <button className="primary-button" type="submit">
                        追加
                      </button>
                    </form>

                    <div className="management-list">
                      {todoLists.map((item) => (
                        <div className="management-item" key={item}>
                          {editingList === item ? (
                            <form
                              className="management-edit-form"
                              onSubmit={(e) => {
                                e.preventDefault();
                                renameList(item);
                              }}
                            >
                              <input
                                autoFocus
                                value={listEditValue}
                                onChange={(e) =>
                                  setListEditValue(e.target.value)
                                }
                              />
                              <button type="submit">保存</button>
                              <button
                                type="button"
                                className="cancel-button"
                                onClick={() => setEditingList(null)}
                              >
                                取消
                              </button>
                            </form>
                          ) : (
                            <>
                              <span>▱ {item}</span>
                              <div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingList(item);
                                    setListEditValue(item);
                                  }}
                                >
                                  編集
                                </button>
                                <button
                                  type="button"
                                  className="delete-text"
                                  onClick={() => deleteList(item)}
                                >
                                  削除
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SCHEDULE */}
          {page === "schedule" && (
            <section>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PLAN YOUR TIME</div>
                  <h1>Schedule</h1>
                  <p className="page-subtitle">
                    予定を登録して、毎日の時間を整理しましょう。
                  </p>
                </div>
              </div>

              <div className="content-two-column">
                <div className="panel">
                  <h3>予定を追加</h3>

                  <form className="stack-form" onSubmit={addSchedule}>
                    <label>
                      予定名
                      <input
                        value={scheduleForm.title}
                        onChange={(e) =>
                          setScheduleForm({
                            ...scheduleForm,
                            title: e.target.value,
                          })
                        }
                        placeholder="例：ミーティング"
                        required
                      />
                    </label>

                    <label>
                      日付
                      <input
                        type="date"
                        value={scheduleForm.date}
                        onChange={(e) =>
                          setScheduleForm({
                            ...scheduleForm,
                            date: e.target.value,
                          })
                        }
                        required
                      />
                    </label>

                    <label>
                      時間
                      <input
                        type="time"
                        value={scheduleForm.time}
                        onChange={(e) =>
                          setScheduleForm({
                            ...scheduleForm,
                            time: e.target.value,
                          })
                        }
                      />
                    </label>

                    <button className="primary-button" type="submit">
                      + 予定を追加
                    </button>
                  </form>
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>登録済みの予定</h3>
                      <p>{schedules.length} 件の予定</p>
                    </div>
                  </div>

                  {schedules.length === 0 ? (
                    <div className="empty-small">
                      予定はまだありません。
                    </div>
                  ) : (
                    [...schedules]
                      .sort((a, b) =>
                        `${a.date}${a.time || "00:00"}`.localeCompare(
                          `${b.date}${b.time || "00:00"}`
                        )
                      )
                      .map((item) => (
                        <div className="schedule-row" key={item.id}>
                          <div className="schedule-date">
                            <strong>{item.date}</strong>
                            <span>{item.time || "終日"}</span>
                          </div>

                          <strong className="schedule-name">
                            {item.title}
                          </strong>

                          <button
                            type="button"
                            className="delete-text"
                            onClick={() =>
                              deleteItem(setSchedules, item.id)
                            }
                          >
                            削除
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* HABITS */}
          {page === "habits" && (
            <section>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">BUILD YOUR ROUTINE</div>
                  <h1>Habits</h1>
                  <p className="page-subtitle">
                    毎日の小さな習慣を記録しましょう。
                  </p>
                </div>
              </div>

              <div className="panel narrow-panel">
                <h3>習慣を追加</h3>

                <form className="inline-add-form" onSubmit={addHabit}>
                  <input
                    value={habitName}
                    onChange={(e) => setHabitName(e.target.value)}
                    placeholder="例：読書を10分する"
                    required
                  />
                  <button className="primary-button" type="submit">
                    追加
                  </button>
                </form>
              </div>

              <div className="habit-list">
                {habits.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">✳</div>
                    <strong>習慣を登録しましょう</strong>
                    <p>続けたいことを追加してみてください。</p>
                  </div>
                ) : (
                  habits.map((habit) => {
                    const dates = habit.completedDates || [];
                    const done = dates.includes(today);

                    return (
                      <div className="habit-card" key={habit.id}>
                        <button
                          type="button"
                          className={`habit-check ${done ? "checked" : ""}`}
                          onClick={() => toggleHabit(habit)}
                          aria-label="今日の達成状態を切り替え"
                        >
                          {done ? "✓" : ""}
                        </button>

                        <div className="habit-info">
                          <strong>{habit.name}</strong>
                          <span>
                            これまでの達成回数：{dates.length} 回
                          </span>
                        </div>

                        <span className={done ? "habit-done" : "habit-undone"}>
                          {done ? "今日達成！" : "今日の記録"}
                        </span>

                        <button
                          type="button"
                          className="delete-text"
                          onClick={() =>
                            deleteItem(setHabits, habit.id)
                          }
                        >
                          削除
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* GOALS */}
          {page === "goals" && (
            <section>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">MAKE IT HAPPEN</div>
                  <h1>Goals</h1>
                  <p className="page-subtitle">
                    大きな目標を小さな行動に分けて、着実に達成しましょう。
                  </p>
                </div>

                <div className="heading-summary">
                  <strong>{goals.length}</strong>
                  <span>件の目標</span>
                </div>
              </div>

              {/* 目標登録フォーム */}
              <div className="panel goal-form-panel">
                <div className="panel-heading">
                  <div>
                    <h3>
                      {editingGoal ? "目標を編集" : "新しい目標を設定"}
                    </h3>
                    <p>大目標・詳細・小目標を登録できます。</p>
                  </div>

                  {editingGoal && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={resetGoalForm}
                    >
                      編集をキャンセル
                    </button>
                  )}
                </div>

                <form className="stack-form" onSubmit={saveGoal}>
                  <label>
                    大目標
                    <input
                      value={goalForm.title}
                      onChange={(e) =>
                        setGoalForm({
                          ...goalForm,
                          title: e.target.value,
                        })
                      }
                      placeholder="例：資格試験に合格する"
                      required
                    />
                  </label>

                  <label>
                    詳細・目的
                    <textarea
                      rows="4"
                      value={goalForm.details}
                      onChange={(e) =>
                        setGoalForm({
                          ...goalForm,
                          details: e.target.value,
                        })
                      }
                      placeholder="目標を設定した理由や、達成したい内容を入力してください。"
                    />
                  </label>

                  <label>
                    ステータス
                    <select
                      value={goalForm.status}
                      onChange={(e) =>
                        setGoalForm({
                          ...goalForm,
                          status: e.target.value,
                        })
                      }
                    >
                      <option value="未着手">未着手</option>
                      <option value="進行中">進行中</option>
                      <option value="達成">達成</option>
                    </select>
                  </label>

                  <div className="subgoal-input-area">
                    <strong>小目標・達成までのステップ</strong>
                    <p className="section-description">
                      大目標を達成するための行動を追加しましょう。
                    </p>

                    <div className="inline-add-form">
                      <input
                        value={newSubGoal}
                        onChange={(e) => setNewSubGoal(e.target.value)}
                        placeholder="例：参考書を1周する"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSubGoal();
                          }
                        }}
                      />

                      <button
                        type="button"
                        className="primary-button"
                        onClick={addSubGoal}
                      >
                        追加
                      </button>
                    </div>

                    <div className="subgoal-edit-list">
                      {goalForm.subGoals.length === 0 ? (
                        <div className="empty-small">
                          小目標はまだありません。
                        </div>
                      ) : (
                        goalForm.subGoals.map((sub) => (
                          <div className="subgoal-edit-item" key={sub.id}>
                            <span>{sub.title}</span>

                            <button
                              type="button"
                              className="delete-text"
                              onClick={() =>
                                deleteSubGoalFromForm(sub.id)
                              }
                            >
                              削除
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="form-actions">
                    <button className="primary-button" type="submit">
                      {editingGoal ? "変更を保存" : "+ 目標を追加"}
                    </button>
                  </div>
                </form>
              </div>

              {/* 目標一覧 */}
              <div className="section-heading-row">
                <div>
                  <div className="eyebrow">MY OBJECTIVES</div>
                  <h2>目標一覧</h2>
                  <p className="section-description">
                    小目標のチェックで達成率が自動更新されます。
                  </p>
                </div>
              </div>

              <div className="goal-grid">
                {goals.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">◎</div>
                    <strong>目標を設定しましょう</strong>
                    <p>達成したいことを登録してください。</p>
                  </div>
                ) : (
                  goals.map((goal) => {
                    const subGoals = goal.subGoals || [];
                    const goalProgress = getGoalProgress(goal);
                    const completedSubGoals = subGoals.filter(
                      (sub) => sub.completed
                    ).length;

                    const status =
                      goal.status ||
                      (goalProgress === 100 ? "達成" : "未着手");

                    return (
                      <div className="panel goal-card" key={goal.id}>
                        <div className="goal-card-top">
                          <h3>{goal.title || goal.name}</h3>

                          <div className="goal-actions">
                            <button
                              type="button"
                              onClick={() => startEditGoal(goal)}
                            >
                              編集
                            </button>

                            <button
                              type="button"
                              className="delete-text"
                              onClick={() => deleteGoal(goal.id)}
                            >
                              削除
                            </button>
                          </div>
                        </div>

                        <div className="goal-status-row">
                          <span
                            className={`goal-status ${
                              status === "達成"
                                ? "status-completed"
                                : status === "進行中"
                                  ? "status-active"
                                  : "status-pending"
                            }`}
                          >
                            {status}
                          </span>
                        </div>

                        <div className="goal-details">
                          <strong>詳細・目的</strong>
                          <p>
                            {goal.details ||
                              "詳細・目的はまだ登録されていません。"}
                          </p>
                        </div>

                        <div className="goal-progress-label">
                          <span>達成率</span>
                          <strong>{goalProgress}%</strong>
                        </div>

                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${goalProgress}%`,
                            }}
                          />
                        </div>

                        <div className="subgoal-list">
                          <div className="subgoal-heading">
                            <strong>小目標</strong>
                            <span>
                              {completedSubGoals}/{subGoals.length} 達成
                            </span>
                          </div>

                          {subGoals.length === 0 ? (
                            <p className="empty-small">
                              小目標はまだ登録されていません。
                            </p>
                          ) : (
                            subGoals.map((sub) => (
                              <label
                                className="subgoal-item"
                                key={sub.id}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(sub.completed)}
                                  onChange={() =>
                                    toggleSubGoal(goal.id, sub.id)
                                  }
                                />

                                <span
                                  className={
                                    sub.completed
                                      ? "subgoal-completed"
                                      : ""
                                  }
                                >
                                  {sub.title}
                                </span>
                              </label>
                            ))
                          )}
                        </div>

                        {goalProgress === 100 && (
                          <div className="goal-completed">
                            🎉 目標達成！おめでとうございます。
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* JOURNAL */}
          {page === "journal" && (
            <section>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">YOUR DAILY NOTES</div>
                  <h1>Journal</h1>
                  <p className="page-subtitle">
                    日々の出来事や気づきを書き留めましょう。
                  </p>
                </div>
              </div>

              <div className="content-two-column journal-layout">
                <div className="panel">
                  <h3>今日の記録</h3>

                  <form className="stack-form" onSubmit={addJournal}>
                    <label>
                      タイトル
                      <input
                        value={journalForm.title}
                        onChange={(e) =>
                          setJournalForm({
                            ...journalForm,
                            title: e.target.value,
                          })
                        }
                        placeholder="今日の振り返り"
                      />
                    </label>

                    <label>
                      内容
                      <textarea
                        rows="7"
                        value={journalForm.content}
                        onChange={(e) =>
                          setJournalForm({
                            ...journalForm,
                            content: e.target.value,
                          })
                        }
                        placeholder="今日あったこと、感じたこと..."
                      />
                    </label>

                    <button className="primary-button" type="submit">
                      記録を保存
                    </button>
                  </form>
                </div>

                <div className="journal-entries">
                  <div className="panel-heading">
                    <div>
                      <h3>過去の記録</h3>
                      <p>{journals.length} 件</p>
                    </div>
                  </div>

                  {journals.length === 0 ? (
                    <div className="empty-small">
                      記録はまだありません。
                    </div>
                  ) : (
                    journals.map((journal) => (
                      <article
                        className="journal-card"
                        key={journal.id}
                      >
                        <div className="journal-date">
                          {journal.date}
                        </div>

                        <div className="journal-card-top">
                          <h3>{journal.title || "無題"}</h3>

                          <button
                            type="button"
                            className="delete-text"
                            onClick={() =>
                              deleteItem(setJournals, journal.id)
                            }
                          >
                            削除
                          </button>
                        </div>

                        <p>{journal.content}</p>
                      </article>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* CALENDAR */}
          {page === "calendar" && (
            <section>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">YOUR MONTH AT A GLANCE</div>
                  <h1>Calendar</h1>
                  <p className="page-subtitle">
                    登録した予定を月ごとに確認できます。
                  </p>
                </div>
              </div>

              <div className="panel calendar-panel">
                <div className="calendar-header">
                  <button
                    type="button"
                    className="calendar-arrow"
                    onClick={() =>
                      setCalendarDate(
                        new Date(
                          calendarDate.getFullYear(),
                          calendarDate.getMonth() - 1,
                          1
                        )
                      )
                    }
                    aria-label="前の月"
                  >
                    ‹
                  </button>

                  <h2>
                    {calendarDate.getFullYear()}年{" "}
                    {calendarDate.getMonth() + 1}月
                  </h2>

                  <button
                    type="button"
                    className="calendar-arrow"
                    onClick={() =>
                      setCalendarDate(
                        new Date(
                          calendarDate.getFullYear(),
                          calendarDate.getMonth() + 1,
                          1
                        )
                      )
                    }
                    aria-label="次の月"
                  >
                    ›
                  </button>

                  <button
                    type="button"
                    className="text-button today-button"
                    onClick={() => setCalendarDate(new Date())}
                  >
                    今月
                  </button>
                </div>

                <div className="calendar-grid">
                  {["日", "月", "火", "水", "木", "金", "土"].map(
                    (day) => (
                      <div className="calendar-weekday" key={day}>
                        {day}
                      </div>
                    )
                  )}

                  {calendarCells.map((day, index) => {
                    if (!day) {
                      return (
                        <div
                          className="calendar-cell blank"
                          key={`blank-${index}`}
                        />
                      );
                    }

                    const dateString = getLocalDate(
                      new Date(
                        calendarDate.getFullYear(),
                        calendarDate.getMonth(),
                        day
                      )
                    );

                    const events = schedulesForDate(dateString);

                    return (
                      <div
                        className={`calendar-cell ${
                          dateString === today ? "is-today" : ""
                        }`}
                        key={dateString}
                      >
                        <span className="calendar-day-number">
                          {day}
                        </span>

                        {events.slice(0, 2).map((event) => (
                          <div
                            className="calendar-event"
                            key={event.id}
                            title={event.title}
                          >
                            {event.title}
                          </div>
                        ))}

                        {events.length > 2 && (
                          <span className="more-events">
                            +{events.length - 2}件
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="calendar-note">
                  予定の追加・編集はScheduleから行えます。
                </p>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => openPage("schedule")}
                >
                  Scheduleを開く →
                </button>
              </div>
            </section>
          )}

        </div>
      </main>
    </div>
  );
}

export default App;
