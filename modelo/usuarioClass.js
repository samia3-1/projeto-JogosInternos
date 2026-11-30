class Usuario{
    #id
    #nome
    constructor(nome, id){
        this.#nome = nome
        this.#id = id
    }

    get id() {
        return this.#id
    }

    set id(num) {
        this.#id = num
    }

    get nome() {
        return this.#nome
    }

    set nome(name) {
        this.#nome = name
    }
}

module.exports = Usuario