class MiniVue {
  constructor(options) {
    this.$el = document.querySelector(options.el);
    this.$data = this.reactive(options.data);
    this.$methods = options.methods || {};
    this.$routes = options.routes || {};
    this.bindMethods();
    this.compile(this.$el);
    this.initRouter();
  }

  reactive(obj) {
    let activeEffect = null;
    const depsMap = new Map();

    const track = (key) => {
      if (!activeEffect) return;
      let dep = depsMap.get(key);
      if (!dep) {
        dep = new Set();
        depsMap.set(key, dep);
      }
      dep.add(activeEffect);
    };

    const trigger = (key) => {
      const dep = depsMap.get(key);
      if (dep) dep.forEach((fn) => fn());
    };

    const proxy = new Proxy(obj, {
      get: (target, key) => {
        track(key);
        return target[key];
      },
      set: (target, key, value) => {
        target[key] = value;
        trigger(key);
        return true;
      },
    });

    const effect = (fn) => {
      activeEffect = fn;
      fn();
      activeEffect = null;
    };

    this.effect = effect;
    return proxy;
  }

  bindMethods() {
    for (const key in this.$methods) {
      this.$methods[key] = this.$methods[key].bind(this.$data);
    }
  }

  compile(el) {
    const nodes = el.querySelectorAll("*");
    nodes.forEach((node) => {
      Array.from(node.attributes).forEach((attr) => {
        const name = attr.name;
        const exp = attr.value;

        // v-text
        if (name === "v-text") {
          this.effect(() => {
            node.innerText = this.$data[exp];
          });
        }

        // v-model
        if (name === "v-model") {
          this.effect(() => {
            node.value = this.$data[exp];
          });
          node.addEventListener("input", (e) => {
            this.$data[exp] = e.target.value;
          });
        }

        // v-on
        if (name.startsWith("v-on:")) {
          const event = name.split(":")[1];
          node.addEventListener(event, () => {
            this.$methods[exp]();
          });
        }

        // v-if
        if (name === "v-if") {
          this.effect(() => {
            node.style.display = this.$data[exp] ? "" : "none";
          });
        }

        // v-for
        if (name === "v-for") {
          const [item, list] = exp.split(" in ");
          this.effect(() => {
            const parent = node.parentNode;
            parent.innerHTML = "";
            this.$data[list].forEach((val) => {
              const li = document.createElement(node.tagName);
              li.innerText = val;
              parent.appendChild(li);
            });
          });
        }
      });
    });
  }

  // ---------------- router 改寫
  initRouter() {
    const view = document.querySelector("#view");

    const render = async () => {
      let path = location.hash.slice(1);
      if (!path) path = "/";
      const url = this.$routes[path];
      if (url) {
        try {
          const res = await fetch(url);
          view.innerHTML = await res.text();
        } catch (e) {
          view.innerHTML = "載入頁面失敗";
        }
      } else {
        view.innerHTML = "404";
      }
    };

    window.addEventListener("hashchange", render);
    render();
  }
}
