import { Component, Inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Artist } from '../../models/artist';
import {MatTableDataSource, MatTableModule} from '@angular/material/table';
import { SelectionModel } from '@angular/cdk/collections';
import {MatCheckboxModule} from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-artist-connection-modal',
  standalone: true,
  imports: [MatDialogModule, MatTableModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  templateUrl: './artist-connection-modal.component.html',
  styleUrl: './artist-connection-modal.component.scss'
})
export class ArtistConnectionModalComponent implements OnInit{
  allArtists = signal<Artist[]>([]);
  selectedArtistsIds = signal<any>([]);
  displayedColumns: string[] = ['name', 'artForm', 'select'];
  dataSource = new MatTableDataSource<Artist>([]);
  selection = new SelectionModel<Artist>(true, []);
  constructor(public dialogRef: MatDialogRef<ArtistConnectionModalComponent>, @Inject(MAT_DIALOG_DATA) private data: {allArtists: Artist[], selectedArtists: any[]}) {
    this.allArtists.set(this.data?.allArtists);
    this.selectedArtistsIds.set(this.data?.selectedArtists);
  }
  
  ngOnInit(): void {
    this.dataSource.data = this.allArtists();
    if(this.dataSource.data.length > 0) {
      const previouslySelectedArtists = this.allArtists().filter(
        artist => this.selectedArtistsIds().includes(artist._id)
      );
      this.selection.select(...previouslySelectedArtists);
    }
  }

    /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }
    this.selection.select(...this.dataSource.data);
  }

  checkboxLabel(row?: Artist): string {
    if (!row) {
      return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
    }
    return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row`;
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  saveArtists() {
    const artistIds = this.selection.selected.map(
      artist => artist._id
    );
    this.dialogRef.close({data: artistIds});
    this.selection.clear();
  }
}
