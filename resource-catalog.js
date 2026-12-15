// [分类, [[名称, 公开网址, 可选的关联章节], …]]
const directoryGroups = {
  links: [
    ["搜索与资讯", [
      ["百度", "https://www.baidu.com/"],
      ["Google", "https://www.google.com/"],
      ["必应", "https://www.bing.com/"],
      ["知乎", "https://www.zhihu.com/"],
      ["微博", "https://weibo.com/"],
      ["今日热榜", "https://tophub.today/"],
      ["中文维基百科", "https://zh.wikipedia.org/"],
      ["Wikipedia", "https://en.wikipedia.org/"]
    ]],
    ["学习与开发", [
      ["GitHub", "https://github.com/"],
      ["CSDN", "https://www.csdn.net/"],
      ["Stack Overflow", "https://stackoverflow.com/"],
      ["MDN", "https://developer.mozilla.org/zh-CN/"],
      ["掘金", "https://juejin.cn/"],
      ["Gitee", "https://gitee.com/"],
      ["GitLab", "https://gitlab.com/"]
    ]],
    ["技术社区", [
      ["开源中国", "https://www.oschina.net/"],
      ["思否 SegmentFault", "https://segmentfault.com/"],
      ["博客园", "https://www.cnblogs.com/"],
      ["21ic 电子网", "https://www.21ic.com/"],
      ["极术社区", "https://aijishu.com/"]
    ]],
    ["公开课与新知", [
      ["中国大学 MOOC", "https://www.icourse163.org/"],
      ["学堂在线", "https://www.xuetangx.com/"],
      ["Coursera", "https://www.coursera.org/"],
      ["3Blue1Brown", "https://www.3blue1brown.com/"],
      ["TED", "https://www.ted.com/"],
      ["果壳", "https://www.guokr.com/"]
    ]],
    ["学术检索", [
      ["Google 学术", "https://scholar.google.com/"],
      ["中国知网", "https://www.cnki.net/"],
      ["万方数据", "https://www.wanfangdata.com.cn/"],
      ["国家标准全文公开", "https://openstd.samr.gov.cn/bzgk/gb/index"],
      ["学信网", "https://www.chsi.com.cn/"],
      ["中国科大图书馆", "https://lib.ustc.edu.cn/"],
      ["中国科大研究生院", "https://gradschool.ustc.edu.cn/"]
    ]],
    ["影音与阅读", [
      ["哔哩哔哩", "https://www.bilibili.com/"],
      ["豆瓣", "https://www.douban.com/"],
      ["网易云音乐", "https://music.163.com/"],
      ["YouTube", "https://www.youtube.com/"],
      ["喜马拉雅", "https://www.ximalaya.com/"],
      ["优酷", "https://www.youku.com/"],
      ["抖音", "https://www.douyin.com/"],
      ["简书", "https://www.jianshu.com/"]
    ]],
    ["办公与生活", [
      ["飞书", "https://www.feishu.cn/"],
      ["OneDrive", "https://onedrive.live.com/"],
      ["OneNote", "https://www.onenote.com/"],
      ["Microsoft 365", "https://www.microsoft365.com/"],
      ["京东", "https://www.jd.com/"],
      ["淘宝", "https://www.taobao.com/"],
      ["天猫", "https://www.tmall.com/"]
    ]],
    ["地图与出行", [
      ["高德地图", "https://www.amap.com/"],
      ["百度地图", "https://map.baidu.com/"],
      ["Google 地图", "https://www.google.com/maps"],
      ["AirPano 全景旅行", "https://www.airpano.com/"],
      ["全球实时风景", "https://www.skylinewebcams.com/"]
    ]],
    ["城市服务", [
      ["天地图 · 上海", "https://shanghai.tianditu.gov.cn/"],
      ["上海一网通办", "https://zwdt.sh.gov.cn/"],
      ["上海公积金", "https://www.shzfgjj.cn/"],
      ["国家政务服务平台", "https://gjzwfw.www.gov.cn/"]
    ]],
    ["运动与赛事", [
      ["世界田联", "https://worldathletics.org/"],
      ["NBA", "https://www.nba.com/"],
      ["LPL 赛事", "https://lpl.qq.com/"],
      ["奥林匹克运动会", "https://www.olympics.com/zh/"]
    ]]
  ],
  tools: [
    ["AI 助手", [
      ["ChatGPT", "https://chatgpt.com/"],
      ["DeepSeek", "https://chat.deepseek.com/"],
      ["Claude", "https://claude.ai/"],
      ["Gemini", "https://gemini.google.com/"],
      ["通义千问 Qwen", "https://chat.qwen.ai/"]
    ]],
    ["开发工具", [
      ["JSON 格式化", "https://jsonformatter.org/"],
      ["正则表达式", "https://regex101.com/"],
      ["在线代码", "https://codepen.io/"],
      ["Can I Use", "https://caniuse.com/"],
      ["时间戳转换", "https://www.epochconverter.com/"],
      ["在线工具 Tool.lu", "https://tool.lu/"],
      ["清华开源镜像站", "https://mirrors.tuna.tsinghua.edu.cn/"],
      ["GitBook", "https://www.gitbook.com/"]
    ]],
    ["效率工具", [
      ["Google 翻译", "https://translate.google.com/"],
      ["DeepL", "https://www.deepl.com/translator"],
      ["图片压缩", "https://squoosh.app/"],
      ["PDF 工具", "https://www.ilovepdf.com/"],
      ["流程图", "https://app.diagrams.net/"],
      ["稿定抠图", "https://www.gaoding.com/koutu"],
      ["迅捷流程图", "https://www.liuchengtu.com/"],
      ["奶牛快传", "https://cowtransfer.com/"]
    ]],
    ["芯片与电路", [
      ["半导小芯 · 数据手册", "https://www.semiee.com/"],
      ["立创开源硬件", "https://oshwhub.com/"],
      ["Arm 工具下载", "https://developer.arm.com/downloads/"],
      ["NVIDIA 开发者", "https://developer.nvidia.com/"]
    ]],
    ["云服务", [
      ["阿里云", "https://www.aliyun.com/"],
      ["腾讯云", "https://cloud.tencent.com/"],
      ["华为云", "https://www.huaweicloud.com/"],
      ["亚马逊云科技", "https://aws.amazon.com/cn/"],
      ["Google Cloud", "https://cloud.google.com/"]
    ]]
  ],
  ai: [
    ["实验与训练", [
      ["Google Colab", "https://colab.research.google.com/"],
      ["神经网络游乐场", "https://playground.tensorflow.org/"],
      ["ModelArts 文档", "https://support.huaweicloud.com/modelarts/"],
      ["NVIDIA 深度学习学院", "https://www.nvidia.com/en-us/training/"],
      ["NVIDIA GTC 大会", "https://www.nvidia.com/en-us/gtc/"]
    ]],
    ["数据处理与绘图", [
      ["Anaconda", "https://www.anaconda.com/"],
      ["pandas 官方文档", "https://pandas.pydata.org/docs/"],
      ["Matplotlib 绘图", "https://matplotlib.org/stable/api/pyplot_summary.html"],
      ["NumPy 数值计算", "https://numpy.org/doc/stable/"]
    ]],
    ["机器学习框架", [
      ["scikit-learn", "https://scikit-learn.org/stable/"],
      ["TensorFlow", "https://www.tensorflow.org/"],
      ["Keras", "https://keras.io/"]
    ]],
    ["计算机视觉与机器人", [
      ["OpenCV", "https://opencv.org/"],
      ["dlib 算法库", "https://dlib.net/"],
      ["斯坦福视觉实验室", "https://vision.stanford.edu/"],
      ["Gazebo 机器人仿真", "https://gazebosim.org/"],
      ["Boston Dynamics", "https://bostondynamics.com/"]
    ]],
    ["开放数据与竞赛", [
      ["Kaggle 竞赛", "https://www.kaggle.com/competitions"],
      ["Kaggle 数据集", "https://www.kaggle.com/datasets"],
      ["阿里云天池", "https://tianchi.aliyun.com/"],
      ["UCI 机器学习数据集", "https://archive.ics.uci.edu/"],
      ["COCO 物体检测数据集", "https://cocodataset.org/"],
      ["ImageNet 图像库", "https://www.image-net.org/"],
      ["AWS 开放数据", "https://registry.opendata.aws/"]
    ]]
  ],
  books: [
    ["体系结构与 GPU", [
      ["RISC-V 物理内存保护", "https://tinylab.org/riscv-pmp-1/", "CPU指令集与架构"],
      ["CUDA 矩阵乘法优化", "https://siboehm.com/articles/22/CUDA-MMM", "GPU与AI加速器"],
      ["蜗窝科技 · 嵌入式系统", "https://www.wowotech.net/", "嵌入式与板级硬件"]
    ]],
    ["操作系统与内核", [
      ["Linux 存储栈图解", "https://www.thomas-krenn.com/en/wiki/Linux_Storage_Stack_Diagram", "操作系统原理"],
      ["Linux 内核笔记", "https://www.cnblogs.com/LoyenWang/tag/linux/", "Linux内核与驱动"],
      ["eBPF 中文教程", "https://www.ebpf.top/", "调试与性能优化"]
    ]],
    ["编程与算法", [
      ["斯坦福位运算技巧", "https://graphics.stanford.edu/~seander/bithacks.html", "算法与数据结构"],
      ["CLRS 算法导论习题", "https://walkccc.me/CLRS/", "算法与数据结构"],
      ["重构与设计模式", "https://refactoring.guru/zh", "安全与工程质量"],
      ["莫烦 Python 教程", "https://morvanzhou.github.io/", "编程语言与工具链"],
      ["菜鸟教程", "https://www.runoob.com/", "Web前端"]
    ]],
    ["机器学习与视觉", [
      ["动手学深度学习", "https://zh.d2l.ai/", "人工智能与大模型"],
      ["CS231n 课程笔记", "https://cs231n.github.io/", "人工智能与大模型"],
      ["spaCy · 词向量实践", "https://explosion.ai/blog/sense2vec-with-spacy", "人工智能与大模型"]
    ]]
  ]
};

// [章节, 知识点, 实践任务, 资源]。章节顺序对应浏览器里已保存的学习进度。
const studyCatalog = {
  hardware: [
    ["电路与数字逻辑", "电压电流 → MOSFET → 门电路 → 时序逻辑", "搭建计数器与简单ALU", [
      ["MIT 6.002 电路", "https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/"],
      ["Nand2Tetris", "https://www.nand2tetris.org/"],
      ["Logisim Evolution", "https://github.com/logisim-evolution/logisim-evolution"],
      ["德州仪器 TI", "https://www.ti.com.cn/"],
      ["英飞凌 · 电机控制", "https://www.infineon.com/cms/cn/applications/motor-control-drives/"]
    ]],
    ["半导体与芯片工艺", "CMOS、晶圆、光刻、封装、良率", "阅读PDK与标准单元", [
      ["SkyWater PDK", "https://skywater-pdk.readthedocs.io/"],
      ["ASML 光刻技术", "https://www.asml.com/en/technology"],
      ["OpenROAD", "https://openroad.readthedocs.io/"],
      ["GF180MCU 工艺设计套件", "https://gf180mcu-pdk.readthedocs.io/en/latest/"],
      ["OpenLane 芯片实现流程", "https://openlane2.readthedocs.io/en/latest/"]
    ]],
    ["RTL与芯片设计", "Verilog、SystemVerilog、综合、STA、CDC", "实现UART并编写测试平台", [
      ["Verilator", "https://verilator.org/guide/latest/"],
      ["Yosys", "https://yosyshq.readthedocs.io/"],
      ["cocotb", "https://docs.cocotb.org/"],
      ["一生一芯", "https://ysyx.oscc.cc/"],
      ["Synopsys 芯片 IP", "https://www.synopsys.com/designware-ip.html"]
    ]],
    ["CPU指令集与架构", "ARM、x86、RISC-V、特权级、异常、中断", "编写汇编并观察指令执行", [
      ["Arm 文档", "https://developer.arm.com/documentation"],
      ["Intel SDM", "https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html"],
      ["RISC-V 规范", "https://docs.riscv.org/"],
      ["SiFive · RISC-V", "https://www.sifive.com/"],
      ["平头哥半导体", "https://www.t-head.cn/"]
    ]],
    ["CPU微架构", "流水线、乱序执行、分支预测、Cache、TLB", "使用gem5分析缓存与分支", [
      ["gem5", "https://www.gem5.org/documentation/"],
      ["BOOM 乱序核", "https://docs.boom-core.org/"],
      ["Berkeley CS61C", "https://cs61c.org/"],
      ["缓存一致性 · MESI 演示", "https://www.scss.tcd.ie/Jeremy.Jones/VivioJS/caches/MESIHelp.htm"],
      ["指令延迟与吞吐量 · uops.info", "https://uops.info/"]
    ]],
    ["SoC与总线", "AXI、AHB、APB、DMA、IOMMU、中断控制器", "理解SoC地址映射与DMA", [
      ["Arm AMBA", "https://www.arm.com/architecture/system-architectures/amba"],
      ["Devicetree", "https://www.devicetree.org/specifications/"],
      ["LiteX", "https://github.com/enjoy-digital/litex"],
      ["Arteris 片上互连", "https://www.arteris.com/"],
      ["OpenAMP · RPMsg 协议", "https://openamp.readthedocs.io/en/latest/protocol_details/rpmsg_protocol.html"]
    ]],
    ["存储与互连", "DDR、SRAM、Flash、PCIe、USB、UFS", "分析内存带宽与PCIe拓扑", [
      ["JEDEC", "https://www.jedec.org/"],
      ["PCI-SIG", "https://pcisig.com/"],
      ["USB-IF", "https://www.usb.org/documents"],
      ["长鑫存储", "https://www.cxmt.com/"],
      ["NVMe 规范", "https://nvmexpress.org/specifications/"]
    ]],
    ["GPU与AI加速器", "SIMT、GPU内存、NPU、矩阵计算", "实现并优化矩阵乘法", [
      ["CUDA", "https://docs.nvidia.com/cuda/"],
      ["MLIR", "https://mlir.llvm.org/"],
      ["Apache TVM", "https://tvm.apache.org/"],
      ["NVIDIA NVML 接口", "https://docs.nvidia.com/deploy/nvml-api/index.html"],
      ["NVIDIA GPU 开源内核模块", "https://github.com/NVIDIA/open-gpu-kernel-modules"]
    ]],
    ["FPGA与验证", "时钟约束、时序收敛、仿真、形式验证", "在FPGA上运行简单处理器", [
      ["AMD FPGA 文档", "https://docs.amd.com/"],
      ["SymbiYosys", "https://symbiyosys.readthedocs.io/"],
      ["Chipyard", "https://chipyard.readthedocs.io/"],
      ["Amaranth 硬件设计", "https://amaranth-lang.org/docs/amaranth/latest/"],
      ["VTR · FPGA 布局布线", "https://docs.verilogtorouting.org/en/latest/"]
    ]],
    ["嵌入式与板级硬件", "MCU、GPIO、SPI、I2C、UART、PCB、电源", "制作传感器采集板", [
      ["STM32", "https://www.st.com/en/microcontrollers-microprocessors/stm32-32-bit-arm-cortex-mcus.html"],
      ["KiCad", "https://docs.kicad.org/"],
      ["Zephyr", "https://docs.zephyrproject.org/"],
      ["野火嵌入式文档", "https://doc.embedfire.com/products/link/zh/latest/index.html"],
      ["STM32 中文社区", "https://www.stmcu.org/"]
    ]],
    ["汽车电子与车载芯片", "CAN、LIN、以太网、域控制器、功能安全", "在虚拟CAN上分析报文", [
      ["AUTOSAR", "https://www.autosar.org/"],
      ["Linux SocketCAN", "https://docs.kernel.org/networking/can.html"],
      ["ISO 26262 检索", "https://www.iso.org/"],
      ["COVESA 车辆信号规范", "https://covesa.github.io/vehicle_signal_specification/"],
      ["SocketCAN 工具集", "https://github.com/linux-can/can-utils"]
    ]],
    ["硬件调试与性能", "JTAG、示波器、逻辑分析仪、PMU、功耗", "用OpenOCD调试MCU", [
      ["OpenOCD", "https://openocd.org/doc/html/"],
      ["Sigrok", "https://sigrok.org/wiki/Main_Page"],
      ["Linux perf", "https://perf.wiki.kernel.org/"],
      ["Teledyne LeCroy 示波器", "https://www.teledynelecroy.com/"],
      ["pyOCD 调试文档", "https://pyocd.io/docs/"]
    ]]
  ],
  software: [
    ["编程语言与工具链", "C、C++、Rust、Python、Java、编译链接", "实现命令行工具与单元测试", [
      ["cppreference", "https://en.cppreference.com/"],
      ["Rust Book", "https://doc.rust-lang.org/book/"],
      ["Python", "https://docs.python.org/3/"],
      ["LLVM", "https://llvm.org/docs/"],
      ["Python 官网", "https://www.python.org/"]
    ]],
    ["算法与数据结构", "数组、树、图、动态规划、复杂度", "实现常见数据结构", [
      ["MIT 6.006", "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/"],
      ["OI Wiki", "https://oi-wiki.org/"],
      ["LeetCode", "https://leetcode.cn/"],
      ["Codeforces", "https://codeforces.com/"],
      ["LeetCode 国际站", "https://leetcode.com/"],
      ["牛客 · 剑指 Offer", "https://www.nowcoder.com/ta/coding-interviews"]
    ]],
    ["操作系统原理", "进程、线程、调度、虚拟内存、文件系统", "阅读xv6并实现系统调用", [
      ["OSTEP", "https://pages.cs.wisc.edu/~remzi/OSTEP/"],
      ["MIT xv6", "https://pdos.csail.mit.edu/6.1810/"],
      ["Linux 内核文档", "https://docs.kernel.org/"],
      ["Linux 内核交互地图", "https://makelinux.github.io/kernel/map/"],
      ["QEMU · vhost-user 协议", "https://www.qemu.org/docs/master/interop/vhost-user.html"]
    ]],
    ["Linux内核与驱动", "设备模型、字符设备、IRQ、DMA、内存管理", "编写内核模块与虚拟设备驱动", [
      ["Linux Driver API", "https://docs.kernel.org/driver-api/"],
      ["Bootlin 课程", "https://bootlin.com/training/"],
      ["Linux 源码", "https://github.com/torvalds/linux"],
      ["Bootlin · Linux 源码检索", "https://elixir.bootlin.com/linux/latest/source"],
      ["内核开发工具", "https://docs.kernel.org/dev-tools/index.html"]
    ]],
    ["启动与嵌入式系统", "Bootloader、设备树、BSP、交叉编译、RTOS", "构建QEMU可启动镜像", [
      ["U-Boot", "https://docs.u-boot.org/"],
      ["Yocto", "https://docs.yoctoproject.org/"],
      ["Buildroot", "https://buildroot.org/docs.html"],
      ["FreeRTOS", "https://www.freertos.org/"],
      ["QNX 开发文档", "https://www.qnx.com/developers/docs/"]
    ]],
    ["Android系统与Framework", "AOSP、HAL、Binder、ART、AMS、WMS", "编译AOSP并追踪Binder调用", [
      ["AOSP", "https://source.android.com/docs"],
      ["Android 内核", "https://source.android.com/docs/core/architecture/kernel"],
      ["Android 性能", "https://source.android.com/docs/core/perf"],
      ["AIDL 接口定义", "https://source.android.com/docs/core/architecture/aidl"],
      ["HAL 硬件抽象层", "https://source.android.com/docs/core/architecture/hal"]
    ]],
    ["APP与跨平台开发", "Kotlin、Compose、Swift、Flutter、生命周期", "开发离线笔记APP", [
      ["Android Developers", "https://developer.android.com/"],
      ["Apple Developer", "https://developer.apple.com/documentation/"],
      ["Flutter", "https://docs.flutter.dev/"],
      ["Flutter 中文文档", "https://docs.flutter.cn/"],
      ["Kotlin 开发文档", "https://kotlinlang.org/docs/home.html"]
    ]],
    ["Web前端", "HTML、CSS、JavaScript、TypeScript、React、Vue", "构建响应式个人站", [
      ["MDN", "https://developer.mozilla.org/zh-CN/"],
      ["TypeScript", "https://www.typescriptlang.org/docs/"],
      ["React", "https://react.dev/"],
      ["Vue", "https://cn.vuejs.org/"],
      ["web.dev 前端课程", "https://web.dev/learn/"]
    ]],
    ["网络与通信", "TCP/IP、HTTP、DNS、TLS、Socket、QUIC", "抓包分析HTTP与TCP", [
      ["IETF RFC", "https://www.rfc-editor.org/"],
      ["Wireshark", "https://www.wireshark.org/docs/"],
      ["Beej 网络编程", "https://beej.us/guide/bgnet/"],
      ["MDN · HTTP 协议", "https://developer.mozilla.org/zh-CN/docs/Web/HTTP"],
      ["gRPC 通信", "https://grpc.io/docs/"]
    ]],
    ["后端与数据库", "API、事务、索引、缓存、消息队列", "实现带数据库的REST服务", [
      ["Spring", "https://spring.io/guides"],
      ["PostgreSQL", "https://www.postgresql.org/docs/"],
      ["Redis", "https://redis.io/docs/latest/"],
      ["Kafka", "https://kafka.apache.org/documentation/"],
      ["SQLite 文档", "https://www.sqlite.org/docs.html"]
    ]],
    ["云原生与分布式", "容器、Kubernetes、共识、可观测性、CI/CD", "部署服务并配置监控", [
      ["Docker", "https://docs.docker.com/"],
      ["Kubernetes", "https://kubernetes.io/zh-cn/docs/"],
      ["MIT 6.5840", "https://pdos.csail.mit.edu/6.824/"],
      ["OpenTelemetry", "https://opentelemetry.io/docs/"],
      ["Apache Spark", "https://spark.apache.org/"],
      ["Apache Hadoop", "https://hadoop.apache.org/"]
    ]],
    ["调试与性能优化", "GDB、Sanitizer、ftrace、eBPF、Perfetto", "定位CPU热点和内存泄漏", [
      ["GDB", "https://sourceware.org/gdb/documentation/"],
      ["Perfetto", "https://perfetto.dev/docs/"],
      ["eBPF", "https://ebpf.io/"],
      ["Clang Sanitizers", "https://clang.llvm.org/docs/"],
      ["Valgrind 内存调试", "https://valgrind.org/docs/manual/"]
    ]],
    ["安全与工程质量", "权限、内存安全、测试、Git、代码审查", "搭建测试与安全扫描流程", [
      ["OWASP", "https://owasp.org/"],
      ["Git", "https://git-scm.com/doc"],
      ["GitHub Actions", "https://docs.github.com/actions"],
      ["GoogleTest", "https://google.github.io/googletest/"],
      ["Learn Git Branching", "https://learngitbranching.js.org/"]
    ]],
    ["人工智能与大模型", "机器学习、Transformer、推理、量化、部署", "训练小模型并部署推理", [
      ["PyTorch", "https://pytorch.org/docs/stable/"],
      ["Hugging Face Learn", "https://huggingface.co/learn"],
      ["ONNX Runtime", "https://onnxruntime.ai/docs/"],
      ["vLLM 推理服务", "https://docs.vllm.ai/en/latest/"],
      ["PyTorch 实战教程", "https://docs.pytorch.org/tutorials/"]
    ]]
  ]
};
