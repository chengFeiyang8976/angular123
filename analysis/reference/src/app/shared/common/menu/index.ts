/*
 * Copyright (c) 2021. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
 * Morbi non lorem porttitor neque feugiat blandit. Ut vitae ipsum eget quam lacinia accumsan.
 * Etiam sed turpis ac ipsum condimentum fringilla. Maecenas magna.
 * Proin dapibus sapien vel ante. Aliquam erat volutpat. Pellentesque sagittis ligula eget metus.
 * Vestibulum commodo. Ut rhoncus gravida arcu.
 */

/**
 * TODO 自定义鼠标右键
 * options:
 * {
 *  menus:[{
 *    name: string,
 *    onClick: Function
 *  }],
 * }
 */
export const ContextMenu = function (options) {
    let instance;

    function createMenu() {
        const ul = document.createElement('ul');
        ul.id = 'menu_r';
        ul.classList.add('custom-context-menu');
        const { menus } = options;
        if (menus && menus.length > 0) {
            for (let menu of menus) {
                const li = document.createElement('li');
                li.textContent = menu.name;
                li.onclick = menu.onClick;
                ul.appendChild(li);
            }
        }
        const body = document.querySelector('body');
        body.appendChild(ul);
        return ul;
    }

    return {
        getInstance: function () {
            // let is_exit = document.getElementById('menu_r');
            if (!instance) {
                instance = createMenu();
            }
            return instance;
        },
    };
};

const contextMenu = ContextMenu({
    menus: [
        {
            name: '严控',
            onClick: function (e) {
                console.log(abp);
            },
        },
        {
            name: '查看详情',
            onClick: function (e) {
                // console.log('menu2 clicked');
            },
        },
        {
            name: '查看历史轨迹',
            onClick: function (e) {
                // console.log('menu3 clicked');
            },
        },
    ],
});

export function showMenu(e) {
    e.preventDefault();
    const menus = contextMenu.getInstance();
    menus.style.top = `${e.clientY}px`;
    menus.style.left = `${e.clientX}px`;
    menus.classList.remove('hidden');
}

export function hideMenu(e) {
    const menus = contextMenu.getInstance();
    menus.classList.add('hidden');
}

// document.addEventListener('contextmenu', showMenu);
document.addEventListener('click', hideMenu);
// document.addEventListener('contextmenu', hideMenu);
