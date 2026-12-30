export const ePieChartOptions = {
    tooltip: {
        trigger: "item",
        backgroundColor: "rgba(0, 32, 47, 0.9)",
        borderColor: "rgba(0, 32, 47, 0.9)",
        textStyle: {
            color: "#fff",
        },
    },
    legend: {
        type: "scroll",
        width: 80,
        orient: "vertical",
        right: 10,
        top: 20,
        bottom: 20,
        data: [],
        textStyle: {
            color: "#fff",
        },
    },
    series: [
        {
            type: "pie",
            radius: "50%",
            center: ["40%", "50%"],
            data: [],
            emphasis: {
                itemStyle: {
                    shadowBlur: 10,
                    shadowOffsetX: 0,
                    shadowColor: "rgba(0, 0, 0, 0.5)",
                },
            },
            label: {
                show: false,
            },
            labelLine: {
                show: false,
            },
        },
    ],
};
export const eBarChartOptions = {
    legend: {
        data: [],
        textStyle: {
            color: '#fff'
        }
    },
    tooltip: {
        backgroundColor: "rgba(0, 32, 47, 0.9)",
        borderColor: "rgba(0, 32, 47, 0.9)",
        textStyle: {
            color: "#fff",
        },
    },
    grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
    },
    textStyle: {
        color: '#fff'
    },
    color: ['#60acfc', '#749f83', '#feb64d', '#ff7c7c', '#9287e7', '#5bc49f', '#ca8622', '#bda29a','#6e7074', '#546570', '#c4ccd3'],
    xAxis: {
        type: "category",
        data: [],
        textStyle: {
            color: '#fff'
        }
    },
    yAxis: {
        splitLine: {
            show: false
        },
        textStyle: {
            color: '#fff'
        }
    },
    series: [],
};