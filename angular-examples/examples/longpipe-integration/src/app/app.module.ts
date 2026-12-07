import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RealtimeKitComponentsModule } from '@cloudflare/realtimekit-angular-ui';
import { AppComponent } from './app.component';
import { EffectsDialogComponent } from './effects-dialog.component';

@NgModule({
  declarations: [AppComponent, EffectsDialogComponent],
  imports: [BrowserModule, RealtimeKitComponentsModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
