import { Component, Input, OnInit } from '@angular/core';

@Component({
  selector: 'app-card',
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.css'],
  imports: []
})
export class CardComponent implements OnInit {

  @Input() title!: string;
  @Input() value!: number;
  @Input() color!: string;

  constructor() { }

  ngOnInit() {
  }

}
