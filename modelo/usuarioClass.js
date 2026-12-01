class Usuario {
    #id;
    #nome;
    #email;
    #senha;

    constructor(id, nome, email, senha) {
        this.#id = id;
        this.#nome = nome;
        this.#email = email;
        this.#senha = senha;
    }

    get id() {
        return this.#id;
    }

    set id(num) {
        this.#id = num;
    }

    get nome() {
        return this.#nome;
    }

    set nome(name) {
        this.#nome = name;
    }

    get email() {
        return this.#email;
    }

    set email(valor) {
        this.#email = valor;
    }

    get senha() {
        return this.#senha;
    }

    set senha(valor) {
        this.#senha = valor;
    }
}

module.exports = Usuario;