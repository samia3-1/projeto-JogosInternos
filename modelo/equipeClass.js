class Equipe{
    #id
    #nome
    #id_treinador
    constructor(id, nome, id_treinador){
        this.#id = id
        this.#nome = nome
        this.#id_treinador = id_treinador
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

    get id_treinador() {
        return this.#id_treinador
    }

    set id_treinador(id) {
        this.#id_treinador = id
    }
}

module.exports = Equipe