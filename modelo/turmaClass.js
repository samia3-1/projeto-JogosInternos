class Turma{
    #id
    #serie
    #classif
    constructor(id, serie, classif){
        this.#id = id
        this.#serie = serie
        this.#classif = classif
    }

    get id() {
        return this.#id
    }

    set id(num) {
        this.#id = num
    }

    get serie() {
        return this.#serie
    }

    set serie(num) {
        this.#serie = num
    }

    get classif() {
        return this.#classif
    }

    set classif(nome) {
        this.#classif = nome
    }
}

module.exports = Turma