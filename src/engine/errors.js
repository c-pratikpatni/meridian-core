export class T24Error extends Error {
  constructor(text, field) {
    super(text);
    this.name = 'T24Error';
    this.field = field;
  }
}
